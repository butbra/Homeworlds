// Reuse the frozen evaluator itself, not a separately implemented heuristic.
#include "bot.cc"
#include "AI.h"
#include <iomanip>
#include <sstream>
namespace research {
double p43_static(const GameState& st,int p) {
    const Weights w={11.428784,14.858498,1.993232,8.815724,6.409099,1.103905,0.078085,28.630376,1.965121,1.717177};
    Options o; o.threat_weight=45; o.capture_exposure_weight=12;
    o.home_reserve_weight=22; o.agency_weight=18; o.siege_weight=35;
    o.freeze_defense_weight=7; o.selective_monopoly=true;
    o.homestar_integrity_weight=20; o.conditional_extended_threat=true;
    return Search{w,o}.eval(st,p);
}
}
#ifdef P43_CALIBRATE
#include <iostream>
int main(){
 int p;std::string s,line;
 while(std::cin>>p){
  std::getline(std::cin,line);s.clear();
  while(std::getline(std::cin,line)&&line!="===END===")s+=line+"\n";
  GameState st;
  if(!st.scan(s.c_str())||st.gameIsOver()){std::cout<<"nan nan 0\n";continue;}
  WholeMove m;bool win=findWinningMove(st,p,&m);
  std::cout<<std::setprecision(12)<<research::p43_static(st,0)<<' '<<(p==1?ai_static_evaluation(st,0):-ai_static_evaluation(st,1))<<' '<<(win?(p==0?1:-1):0)<<'\n';
 }
}
#endif
