#include <vector>
#define main p43_cli_main
#include "main.cc"
#undef main

// Invoke the frozen CLI with in-memory input/output.
extern "C" const char* p43_call(const char* kind, const char* position, int player, const char* history) {
    static std::string result;
    std::vector<std::string> args={"p43",kind,std::to_string(player)};
    if(args[1]=="choose-policy43") {
        args.insert(args.end(),{"2500","8","11.428784,14.858498,1.993232,8.815724,6.409099,1.103905,0.078085,28.630376,1.965121,1.717177","0",history});
    } else if(args[1]!="key" && args[1]!="setup-policy") {
        result="{\"error\":\"Unknown P43 request\"}"; return result.c_str();
    }
    std::vector<char*> argv;for(auto& a:args)argv.push_back(&a[0]);argv.push_back(nullptr);
    std::istringstream input(position);
    std::ostringstream output,errors;
    auto* cinbuf=std::cin.rdbuf(input.rdbuf());
    auto* coutbuf=std::cout.rdbuf(output.rdbuf());
    auto* cerrbuf=std::cerr.rdbuf(errors.rdbuf());
    std::cin.clear();std::cout.clear();std::cerr.clear();
    int code=p43_cli_main(static_cast<int>(args.size()),argv.data());
    std::cin.rdbuf(cinbuf);std::cout.rdbuf(coutbuf);std::cerr.rdbuf(cerrbuf);
    std::cin.clear();std::cout.clear();std::cerr.clear();
    result=code?"{\"error\":"+quote(errors.str())+"}":output.str();
    return result.c_str();
}
