// Summarize one Fuelbook CSV export. Blank days do not lower averages.
#include <algorithm>
#include <array>
#include <cmath>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>

int main(int argc, char** argv) {
    if (argc != 2) {
        std::cerr << "Usage: weekly export.csv\n";
        return 1;
    }
    std::ifstream file(argv[1]);
    std::string line;
    auto invalid = [] {
        std::cerr << "Expected a seven-day Fuelbook export.\n";
        return 1;
    };
    if (!std::getline(file,line)) return invalid();
    if (!line.empty() && line.back()=='\r') line.pop_back();
    if (line!="date,kcal,protein,net_carbs,fat,entries") return invalid();
    std::array<double,4> totals{};
    int days=0, rows=0;
    std::string previous;
    while (std::getline(file,line)) {
        if (++rows>7 || std::count(line.begin(),line.end(),',')!=5) return invalid();
        std::replace(line.begin(),line.end(),',',' ');
        std::istringstream stream(line);
        std::string date,extra;
        int entries;
        std::array<double,4> values{};
        if (!(stream>>date) || date.size()!=10 || date<=previous) return invalid();
        previous=date;
        for (auto& value:values)
            if (!(stream>>value) || !std::isfinite(value) || value<0) return invalid();
        if (!(stream>>entries) || entries<0 || stream>>extra) return invalid();
        if (!entries) continue;
        ++days;
        for (size_t i=0;i<totals.size();++i) totals[i]+=values[i];
    }
    if (rows!=7) return invalid();
    std::cout<<"Logged days: "<<days<<"/7\n";
    if (!days) return 0;
    const char* labels[]={"Calories (kcal)","Protein (g)","Net carbs (g)","Fat (g)"};
    std::cout<<std::fixed<<std::setprecision(1);
    for (size_t i=0;i<totals.size();++i)
        std::cout<<labels[i]<<": "<<totals[i]<<" total, "<<totals[i]/days<<" per logged day\n";
}
