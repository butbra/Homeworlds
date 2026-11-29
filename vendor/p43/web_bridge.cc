#include <vector>
#include <algorithm>
#include <random>
#include "AllMoves.h"
namespace research {double p43_static(const GameState&,int);}

#define main p43_cli_main
#include "main.cc"
#undef main

// Invoke the frozen CLI with in-memory input/output.
extern "C" const char* p43_call(const char* kind, const char* position, int player, const char* history) {
    static std::string result;
    if(std::string(kind)=="inspect") {
        GameState st;
        if((player!=0&&player!=1)||!st.scan(position)) {
            result="{\"error\":\"Invalid P43 analysis position\"}";return result.c_str();
        }
        const bool own=st.hasLost(player),enemy=st.hasLost(1-player);
        const int outcome=own?(enemy?2:1-player):(enemy?player:-1);
        WholeMove reply;
        const bool threatened=outcome==-1 && findWinningMove(st,1-player,&reply);
        if(threatened)research::trim_winning_prefix(st,1-player,reply);
        std::ostringstream out;out<<std::setprecision(12)<<"{\"score\":"<<research::p43_static(st,player)
          <<",\"outcome\":"<<outcome<<",\"losesNext\":"<<(threatened?"true":"false")
          <<",\"winningReply\":"<<quote(threatened?reply.toString():"")<<"}";
        result=out.str();return result.c_str();
    }
    // Sample only exact ties in the frozen preferred_homeworld ranking.
    // The native benchmark setup-policy command and playing search are unchanged.
    if(std::string(kind).rfind("setup-tied-",0)==0) {
        unsigned seed=0;
        std::istringstream in(std::string(kind).substr(11));
        GameState partial;
        if(!(in>>seed)||in.peek()!=EOF||(player!=0&&player!=1)||
           !partial.scan(position)||partial.homeworldOf(player)) {
            result="{\"error\":\"Invalid P43 opening request\"}";return result.c_str();
        }
        const auto* enemy=partial.homeworldOf(1-player);
        std::vector<StarSystem> best;
        double best_score=-1e9;
        for(Size y=SMALL;y<=LARGE;++y)for(Size b=SMALL;b<=LARGE;++b) {
            if(y==b)continue;
            StarSystem proposal(player==0?"Alpha":"Beta");
            proposal.homeworldOf=player;
            proposal.star.insert(YELLOW,y);proposal.star.insert(BLUE,b);
            proposal.ships[player].insert(GREEN,LARGE);
            if(!partial.stash.contains(proposal.pieceCollection()))continue;
            double score=(y!=SMALL&&b!=SMALL?4.0:0.0);
            if(enemy){
                const int overlap=(enemy->star.numberOf(y)>0)+(enemy->star.numberOf(b)>0);
                if(overlap==1)score+=1.5;
                if(y==SMALL&&enemy->star.numberOf(YELLOW,SMALL))score-=4;
                if(b==SMALL&&enemy->star.numberOf(BLUE,SMALL))score-=4;
            }
            if(score>best_score){best.clear();best_score=score;}
            if(score==best_score)best.push_back(proposal);
        }
        if(best.empty()){
            result="{\"error\":\"No legal P43 opening remains\"}";return result.c_str();
        }
        std::mt19937 rng(seed);
        const auto& chosen=best[std::uniform_int_distribution<size_t>(0,best.size()-1)(rng)];
        result=quote(chosen.toString());return result.c_str();
    }
    std::string command(kind);
    int level=10;
    unsigned seed=0;
    if(command.rfind("choose-level-",0)==0) {
        std::istringstream in(command.substr(13)); char dash;
        if(!(in>>level>>dash>>seed)||dash!='-'||level<1||level>10||in.peek()!=EOF) {
            result="{\"error\":\"Invalid P43 difficulty\"}";return result.c_str();
        }
        command="choose-policy43";
    }
    const int budgets[]={0,50,75,100,150,250,400,650,1000,1700,2500};
    const int depths[]={0,1,1,1,2,2,3,3,4,6,8};
    const int weakerChance[]={0,85,70,55,40,25,10,0,0,0,0};
    // Lower levels can choose weaker legal turns. Level 10 is untouched.
    if(command=="choose-policy43" && level<7 && player>=0 && player<=1) {
        std::mt19937 rng(seed);
        if(std::uniform_int_distribution<int>(0,99)(rng)<weakerChance[level]) {
            GameState st;
            if(st.scan(position)&&!st.gameIsOver()) {
                struct Candidate {double score;WholeMove move;};
                std::vector<Candidate> candidates;
                unsigned visited=0;
                auto deadline=std::chrono::steady_clock::now()+std::chrono::milliseconds(100);
                findAllMoves(st,player,false,false,0xF,[&](const WholeMove& move,const GameState& after){
                    ++visited;
                    if(!move.isPass()&&!after.hasLost(player)) {
                        WholeMove legal=move;research::trim_winning_prefix(st,player,legal);
                        GameState checked=st;
                        if(ApplyMove::Whole(checked,player,legal)==ApplyMove::SUCCESS)
                            candidates.push_back({checked.hasLost(1-player)?1e9:research::p43_static(checked,player),legal});
                    }
                    return visited>=128||std::chrono::steady_clock::now()>=deadline;
                });
                if(!candidates.empty()) {
                    std::stable_sort(candidates.begin(),candidates.end(),[](const Candidate& a,const Candidate& b){return a.score>b.score;});
                    unsigned worst=std::min<unsigned>(candidates.size()-1,(7-level)*3);
                    unsigned rank=std::uniform_int_distribution<unsigned>(0,worst)(rng);
                    const auto& chosen=candidates[rank];
                    result="{\"move\":"+quote(chosen.move.toString())+",\"relaxed\":true,\"level\":"+std::to_string(level)+"}";
                    return result.c_str();
                }
            }
        }
    }
    std::vector<std::string> args={"p43",command,std::to_string(player)};
    if(args[1]=="choose-policy43") {
        args.insert(args.end(),{std::to_string(budgets[level]),std::to_string(depths[level]),"11.428784,14.858498,1.993232,8.815724,6.409099,1.103905,0.078085,28.630376,1.965121,1.717177","0",history});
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
