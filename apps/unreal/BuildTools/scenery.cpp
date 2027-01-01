#include "../Source/KOOPWorld/Public/KoopScenery.h"
#include "../Source/KOOPWorld/Public/KoopReliefLevels.h"
#include "../Source/KOOPWorld/Public/KoopFrame.h"
#include "../Source/KOOPWorld/Public/KoopLakePhase.h"
#include "../Source/KOOPWorld/Public/KoopEdges.h"
#include <algorithm>
#include <map>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <iterator>
#include <limits>
#include <vector>

namespace
{
using namespace KoopEdges;
struct Site
{
    Grid High;
    std::array<Grid,9> Relief;
};
int Comparisons=0;
float MaximumBefore=0;

bool Check(const Site& Source)
{
    if (!Source.High.Fine) return false;
    // Around the upgraded central tile, corners may have only a diagonal
    // high-resolution neighbour. Match every incident edge in world space.
    using Point=std::pair<int,int>;
    std::map<Point,float> Known;
    for (const auto& V : Source.High.Points)
        Known[{int(V.P[1]),-int(V.P[0])}]=V.P[2];
    if (Known.size()!=4*Side) return false;
    for (int J=-1;J<=1;++J) for (int I=-1;I<=1;++I)
    {
        if (!I && !J) continue;
        const auto& Base=Source.Relief[(J+1)*3+I+1];
        Around Ring{};
        Ring[(1-J)*3+1-I]=&Source.High;
        Surface Result;
        if (!Result.Build(Base,Ring)) return false;
        for (const auto& V : Base.Points)
        {
            const Point P{int(V.P[1])+I*100000,-int(V.P[0])+J*100000};
            const auto It=Known.find(P);
            if (It!=Known.end()) MaximumBefore=std::max(MaximumBefore,std::abs(It->second-V.P[2]));
        }
        int Matches=0;
        for (const auto& V : Result.Points)
        {
            const int X=int(V.P[1]),Z=-int(V.P[0]);
            if (X!=0 && X!=100000 && Z!=0 && Z!=100000) continue;
            const Point P{X+I*100000,Z+J*100000};
            if (P.first>=0 && P.first<=100000 && P.second>=0 && P.second<=100000)
                ++Matches;
            const auto Added=Known.emplace(P,V.P[2]);
            if (!Added.second)
            {
                if (Added.first->second!=V.P[2]) return false;
                ++Comparisons;
            }
        }
        if (Matches!=(I && J ? 1 : 101)) return false;
        // Remove every neighbour and return byte-for-byte to the source.
        if (!Result.Build(Base,Around{}) || Result.Points.size()!=Base.Points.size() ||
            std::memcmp(Result.Points.data(),Base.Points.data(),Base.Points.size()*sizeof(Vertex))!=0 ||
            Result.Indices!=Base.Indices) return false;
    }
    // Stress every subset of adjacent cells, including a completely
    // surrounded coarse tile and all four double-edge fans.
    for (unsigned Bits=0;Bits<256;++Bits)
    {
        Around Ring{};
        unsigned Mask=Bits;
        for (int K=0;K<9;K++) if (K!=4)
        {
            if (Mask&1u) Ring[K]=&Source.High;
            Mask>>=1;
        }
        Surface Result;
        if (!Result.Build(Source.Relief[4],Ring)) return false;
        std::int64_t Area=0;
        std::vector<bool> Used(Result.Points.size(),false);
        std::map<std::pair<Index,Index>,int> Sides;
        const auto& Tri=Result.Indices;
        for (std::size_t K=0;K<Tri.size();K+=3)
        {
            for (int M=0;M<3;M++)
            {
                const auto A=Tri[K+M],B=Tri[K+(M+1)%3];
                if (A>=Used.size() || B>=Used.size()) return false;
                Used[A]=true;
                ++Sides[std::minmax(A,B)];
            }
            const auto* A=Result.Points[Tri[K]].P;
            const auto* B=Result.Points[Tri[K+1]].P;
            const auto* C=Result.Points[Tri[K+2]].P;
            const std::int64_t Cross=std::int64_t(B[1]-A[1])*std::int64_t(C[0]-A[0])-
                std::int64_t(C[1]-A[1])*std::int64_t(B[0]-A[0]);
            if (Cross<=0) return false;
            Area+=Cross;
        }
        if (Area!=20000000000ll || std::find(Used.begin(),Used.end(),false)!=Used.end()) return false;
        for (const auto& Item : Sides)
        {
            const auto* A=Result.Points[Item.first.first].P;
            const auto* B=Result.Points[Item.first.second].P;
            const bool EdgeOnly=(A[0]==B[0] && (A[0]==0 || A[0]==-100000)) ||
                                (A[1]==B[1] && (A[1]==0 || A[1]==100000));
            if (Item.second!=(EdgeOnly ? 1 : 2)) return false;
        }
    }
    return true;
}
}

int main(int Argc,char** Argv)
{
    using namespace KoopScenery;
    // Crossing a tile changes local metres in the opposite direction
    // to the origin shift. Verify both axes at every map coordinate.
    for (int Km=-999; Km<999; ++Km)
    {
        const double A=KoopLake::Shift(Km),B=KoopLake::Shift(Km+1);
        if (!std::isfinite(A) || std::abs(A)>315.) return 1;
        for (double Rate:{.32,-.35,.41,.71,.75,.93,1.3,1.45,3.15,-3.27,9.96,5.4,2.1,34.,-9.})
        {
            const double Old=(A+1002.42)*Rate,New=(B+2.42)*Rate;
            if (std::abs(std::sin(Old)-std::sin(New))>.0012 ||
                std::abs(std::cos(Old)-std::cos(New))>.0012) return 1;
        }
    }
    if (!ValidDisplay({-1.,0.,0.,99875.,3200.}) ||
        ValidDisplay({0.,.5,0.,0.,0.}) ||
        ValidDisplay({0.,-1000.,0.,0.,0.}) ||
        ValidDisplay({0.,0.,-100000.,0.,0.}) ||
        ValidDisplay({0.,0.,0.,100000.,0.}) ||
        ValidDisplay({0.,0.,0.,0.,std::numeric_limits<double>::quiet_NaN()})) return 1;
    constexpr Range Shared{},Mini{1,2,4},Ultra{1,5,12},Inspect{0,0,0};
    // Same palace tile on the horizon, on approach, at the gates and
    // when backing out. The far group keeps its water and silhouette.
    using namespace KoopSurfaces;
    static_assert(!SurveyInRange(Vista,true) && !SurveyInRange(District,true));
    static_assert(!SurveyInRange(Streets,false) && SurveyInRange(Streets,true));
    static_assert(InRange(EFinish::Garden,District)==EFinish::Original &&
                  InRange(EFinish::Garden,Streets)==EFinish::Garden);
    static_assert(InRange(EFinish::GateTiles,Vista)==EFinish::Original &&
                  InRange(EFinish::GateTiles,Streets)==EFinish::GateTiles);
    static_assert(InRange(EFinish::Bakseok,Vista)==EFinish::Original &&
                  InRange(EFinish::JeongjeonRoof,District)==EFinish::Original);
    static_assert(InRange(EFinish::Namsan,Vista)==EFinish::Namsan &&
                  InRange(EFinish::JamsilLights,District)==EFinish::JamsilLights);
    static_assert(!Shared.Wants(0,0,0,0,Vista) && Shared.Wants(0,0,1,-1,Streets));
    static_assert(Inspect.Wants(0,0,0,0,Streets) && !Inspect.Wants(0,0,0,-1,Streets));
    static_assert(Ultra.Wants(5,-8,17,4,Vista) && !Mini.Wants(5,-8,17,4,Vista));
    static_assert(Ultra.Offer(5,-8,5,-8,District,Vista) && Ultra.Offer(5,-8,5,-8,Streets,District));
    static_assert(!Ultra.Offer(5,-8,5,-8,District,Streets));
    static_assert(Ultra.Offer(5,-8,7,-8,District,Streets));
    static_assert(!Ultra.Offer(-41,449,5,-8,Streets,Empty));
    static_assert(!Ultra.Wants(0,0,0,std::numeric_limits<int>::min(),Streets));
    static_assert(Range::Rank(5,-8,5,-8,Vista)<Range::Rank(5,-8,5,-7,Streets));
    // Saturated coverage can stop polling. The spare ring kept for an
    // immediate return cannot mask even one missing or downgraded cell.
    for (const auto Limits : {Inspect,Shared,Mini,Ultra,Range{14,3,8}})
    {
        const int R=std::max(Limits.Radius,Limits.Horizon);
        std::map<std::pair<int,int>,int> Resident;
        auto Full=[&]()
        {
            return Limits.Covered(5,-8,int(Resident.size()),[&](int X,int Y)
            {
                const auto It=Resident.find({X,Y});
                return It==Resident.end() ? int(Empty) : It->second;
            });
        };
        if (Full()) return 8;
        for (int I=-R; I<=R; ++I)
        for (int J=-R; J<=R; ++J)
        {
            const int D=std::max(std::abs(I),std::abs(J));
            Resident[{5+I,-8+J}]=D<=Limits.Radius ? Streets : D<=Limits.Detail ? District : Vista;
        }
        if (!Full()) return 9;
        Resident[{5+R+1,-8}]=Streets;
        Resident.erase({5,-8});
        if (Full()) return 10;
        Resident[{5,-8}]=District;
        if (Full()) return 11;
        Resident[{5,-8}]=Streets;
        if (!Full()) return 12;
    }
    int Lookups=0;
    if (Range{1000,0,0}.Covered(0,0,1,[&](int,int){ ++Lookups; return Streets; }) || Lookups) return 13;
    ReadWindow Reads;
    if (Reads.CanRead(1,false,true,false) || !Reads.CanRead(1,false,true,true) ||
        Reads.CanRead(1,true,true,true) || !Reads.CanRead(1,false,false,false)) return 14;
    Reads.East=5;
    Reads.South=-8;
    Reads.Completed(1,5,-8,true);
    if (Reads.CanRead(1.1,false,false,false) || !Reads.CanRead(1.13,false,false,false)) return 15;
    Reads.Full=true;
    if (Reads.CanRead(10,false,false,true)) return 16;
    Reads.Moved();
    Reads.Completed(10,183,267,true);
    if (Reads.Matches(183,267) || !Reads.CanRead(10,false,false,false)) return 17;
    // Rebase during upload. Keep the valid partial job and reject an
    // out-of-range result, even if its disk read completed successfully.
    UploadCursor Kept;
    int Added=0;
    auto Advance=[&]()
    {
        return Kept.Advance(3,4,true,[&](int){++Added;},[&](int){++Added;},[](){return true;});
    };
    for (int I=0; I<4; ++I) if (Advance()) return 18;
    if (!Mini.Offer(6,-8,5,-8,Streets,District) || Mini.Offer(183,267,5,-8,Streets,Empty)) return 19;
    for (int I=0; I<3; ++I) if (Advance()) return 20;
    if (!Advance() || Added!=7) return 21;
    // Asset I/O may finish before, during or after a multi-frame upload.
    // Dropping an in-flight tile must reset both cursors on the next visit.
    for (int Delay : {0,1,5,50}) for (int Allowance : {1,2,8,100})
    {
        UploadCursor Progress;
        for (int Visit=0;Visit<3;++Visit)
        {
            Progress={};
            int Parts=0,Sets=0;
            bool Complete=false,Ordered=true;
            for (int Tick=0;Tick<100 && !Complete;++Tick)
            {
                int Work=0;
                Complete=Progress.Advance(5,8,Tick>=Delay,
                    [&](int I){ if (I!=Parts++ || Sets) Ordered=false; },
                    [&](int I){ if (Tick<Delay || Parts!=5 || I!=Sets++) Ordered=false; },
                    [&](){ return ++Work>=Allowance; });
                if (!Ordered || Work>Allowance || (Complete && (Parts!=5 || Sets!=8))) return 1;
                if (!Visit && Tick==0) break;
            }
            if (Visit && !Complete) return 1;
        }
    }
    // A batch may finish before or after a move. No incoming order can
    // lower a tier that is still in range, even on an exact tile boundary.
    int States=0;
    for (const auto Limits : {Shared,Mini,Range{1,3,8},Ultra,Range{14,3,8}})
        for (int X=-15;X<=15;++X) for (int Z=-15;Z<=15;++Z)
            for (int First=1;First<=3;++First)
            {
                int Resident=0;
                for (int I=0;I<6;++I)
                {
                    const int Level=(First+I)%3+1;
                    if (Limits.Offer(0,0,X,Z,Level,Resident)) Resident=Level;
                }
                int Best=0;
                for (int Level=1;Level<=3;++Level)
                    if (Limits.Wants(0,0,X,Z,Level)) Best=Level;
                if (Best!=Resident) return 2;
                ++States;
            }
    if (Argc<31 || (Argc-1)%30) return 3;
    Site Current;
    int CX=0,CZ=0,Joins=0;
    std::size_t Triangles=0,Vertices=0;
    for (int I=1;I<Argc;I+=3)
    {
        const int X=std::atoi(Argv[I]),Z=std::atoi(Argv[I+1]);
        std::ifstream File(Argv[I+2],std::ios::binary);
        std::vector<std::uint8_t> Data(std::istreambuf_iterator<char>(File),{});
        KoopLive::Tile Tile;
        if (!Tile.Open(Data.data(),Data.size(),X,Z)) return 4;
        int Ground=0;
        const int StepNo=((I-1)/3)%10;
        if (StepNo==0) { CX=X; CZ=Z; Current=Site{}; }
        if (std::abs(X-CX)>1 || std::abs(Z-CZ)>1) return 7;
        Tile.Each([&](KoopLive::Surface Type,const KoopGeometry::View& View)
        {
            if (Type==KoopLive::Surface::Terrain)
            {
                auto& Target=StepNo==1 ? Current.High : Current.Relief[(Z-CZ+1)*3+X-CX+1];
                if (Target.Read(View,StepNo==1)) ++Ground;
            }
            Triangles+=View.Indices/3;
            Vertices+=View.Vertices;
        });
        if (Ground!=1 || Tile.Open(Data.data(),Data.size(),X-1,Z) ||
            Tile.Open(Data.data(),Data.size()-1,X,Z)) return 5;
        if (StepNo==9)
        {
            if (!Check(Current)) return 8;
            Joins+=256;
        }
        Data[16]=255;
        if (Tile.Open(Data.data(),Data.size(),X,Z)) return 6;
    }
    std::cout<<"Neighbour sets "<<Joins<<", edge checks "<<Comparisons
        <<", largest initial gap "<<MaximumBefore<<" cm, final gap 0 cm\n";
    std::cout<<"Scenery states "<<States<<", vertices "<<Vertices<<", triangles "<<Triangles<<"\n";
    return 0;
}
