package com.obj33.fuelbook

import android.os.Bundle
import android.webkit.*
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.lifecycle.lifecycleScope
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.NutritionRecord
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.units.Energy
import androidx.health.connect.client.units.Mass
import kotlinx.coroutines.launch
import org.json.JSONObject
import java.time.*

class PrivacyActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(TextView(this).apply {
            setPadding(48,160,48,64)
            textSize = 18f
            text = "Fuelbook stores your diary locally. Only when you choose Share, it writes daily calories, protein, total carbohydrates, fat and fiber to Health Connect. No health records are read or sent to a server. Revoke access or delete shared totals in Health Connect settings."
        })
    }
}

class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private val write = HealthPermission.getWritePermission(NutritionRecord::class)
    private var pending: NutritionRecord? = null
    private val permissions = registerForActivityResult(
        PermissionController.createRequestPermissionResultContract()
    ) { granted ->
        if (pending != null) {
            if (write in granted) submit(false) else finishShare("denied")
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.blockNetworkLoads = true
            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = true
            }
            addJavascriptInterface(object {
                @JavascriptInterface fun send(data: String) {
                    runOnUiThread {
                        if (pending == null) {
                            try {
                                pending = makeRecord(JSONObject(data))
                                submit(true)
                            } catch (_: Exception) { finishShare("error") }
                        }
                    }
                }
            }, "FuelHealth")
            loadUrl("file:///android_asset/index.html")
        }
        web.setOnApplyWindowInsetsListener { v, insets ->
            v.setPadding(insets.systemWindowInsetLeft, insets.systemWindowInsetTop,
                insets.systemWindowInsetRight, insets.systemWindowInsetBottom)
            insets
        }
        setContentView(web)
    }

    private fun makeRecord(data: JSONObject): NutritionRecord {
        val day = LocalDate.parse(data.getString("day"))
        require(!day.isAfter(LocalDate.now()))
        val a = data.getJSONArray("amounts")
        require(a.length() == 5)
        val v = List(5) { a.getDouble(it) }
        require(v.all { it in 0.0..100000.0 } && v[4] <= v[2])
        val time = day.atStartOfDay(ZoneId.systemDefault())
        return NutritionRecord(
            startTime = time.toInstant(), endTime = time.toInstant().plusSeconds(1),
            startZoneOffset = time.offset, endZoneOffset = time.offset,
            energy = Energy.kilocalories(v[0]), protein = Mass.grams(v[1]),
            totalCarbohydrate = Mass.grams(v[2]), totalFat = Mass.grams(v[3]),
            dietaryFiber = Mass.grams(v[4]), name = "Fuelbook daily totals",
            metadata = Metadata.manualEntry(clientRecordId = "fuelbook.$day",
                clientRecordVersion = System.currentTimeMillis())
        )
    }

    private fun submit(ask: Boolean) {
        val record = pending ?: return
        lifecycleScope.launch {
            try {
                if (HealthConnectClient.getSdkStatus(this@MainActivity) != HealthConnectClient.SDK_AVAILABLE) {
                    finishShare("missing")
                    return@launch
                }
                val client = HealthConnectClient.getOrCreate(this@MainActivity)
                if (write !in client.permissionController.getGrantedPermissions()) {
                    if (ask) permissions.launch(setOf(write)) else finishShare("denied")
                    return@launch
                }
                client.insertRecords(listOf(record))
                finishShare("ok")
            } catch (_: Exception) { finishShare("error") }
        }
    }

    private fun finishShare(result: String) {
        pending = null
        web.evaluateJavascript("window.healthResult('$result')", null)
    }
}
