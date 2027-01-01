#pragma once
#include "KoopGatePanels.h"
#include <cstring>
#include <iterator>
#include <map>
#include <set>
#include <utility>

// Recover the bed and end joints from the actual gate painting. Each
// atlas has its own bond. Never stretch one repeating brick pattern over
// the three portals or derive illumination from the daytime picture.
namespace KoopGate
{
struct Bond
{
    struct Row
    {
        double Top=0.,Bottom=0.;
        std::vector<double> Ends;
    };
    std::vector<Row> Rows;

    bool Read(const KoopTexture::View& Day,bool Palace)
    {
        Rows.clear();
        if (!Day.Pixels || Day.Width!=1024 || Day.Height!=1024 || Day.Mode || Day.WrapS || Day.WrapT)
            return false;
        auto Green=[&](int X,int Y){return int(Day.Pixels[4*(Y*1024+X)+1]);};
        // A joint is the dark line between two lighter neighbours.
        // Average along the line so runoff streaks and individual grain
        // flecks cannot turn into long grooves.
        std::vector<int> Beds{3};
        for (int Y=6;Y<=248;++Y)
        {
            int Valley=0;
            for (int X=4;X<508;++X)
                Valley+=Green(X,Y-1)+Green(X,Y+1)-2*Green(X,Y);
            if (Valley>2*20*504) Beds.push_back(Y);
        }
        Beds.push_back(253);
        if (Beds.size()!=(Palace ? 16u : 9u)) return false;
        for (std::size_t I=1;I<Beds.size();++I)
        {
            const int A=Beds[I-1]+2,B=Beds[I]-1;
            if (B-A<6 || B-A>32) return false;
            Row Course{Beds[I-1]+.5,Beds[I]+.5,{}};
            for (int X=6;X<508;++X)
            {
                int Valley=0;
                for (int Y=A;Y<B;++Y)
                    Valley+=Green(X-1,Y)+Green(X+1,Y)-2*Green(X,Y);
                if (Valley<2*23*(B-A)) continue;
                if (!Course.Ends.empty() && X-Course.Ends.back()<28.) return false;
                Course.Ends.push_back(X+.5);
            }
            if (Course.Ends.size()<5 || Course.Ends.size()>11 ||
                Course.Ends.front()<20. || Course.Ends.back()>493.) return false;
            Rows.push_back(std::move(Course));
        }
        return true;
    }

    const Row& At(double V) const
    {
        for (const auto& R:Rows) if (V<R.Bottom) return R;
        return Rows.back();
    }

    double Lift(double U,double V) const
    {
        const auto& R=At(V);
        const auto Last=std::lower_bound(R.Ends.begin(),R.Ends.end(),U);
        const double A=Last==R.Ends.begin() ? 3. : *(Last-1);
        const double B=Last==R.Ends.end() ? 509. : *Last;
        const double Margin=std::min(U-A,B-U);
        const double Bed=std::min(V-R.Top,R.Bottom-V);
        const double Full=Ease(.07,1.33,Margin)*Ease(.06,.91,Bed);
        const double ID=.41*A+.17*B+.92*R.Top;
        const double Face=.84+.201*std::sin(ID)+.11*std::cos(ID+.07*U-.112*V);
        const double Tool=.046*std::sin(.56*U+.27*V)*std::cos(.473*V+ID);
        return Full*(Face+Tool);
    }
};

class Courses : public Panels
{
    using Segment=std::pair<Vec,Vec>;
    static double U(const Point& P) {return 1024.*P.UV[0];}
    static double V(const Point& P) {return 1024.*P.UV[1];}

    struct Bay
    {
        Point P[4]{};
        Vec Along{};
        Point Joint[2]{};
        bool Stacked=false,Consumed=false;
        bool Read(const Point* A,const Point* B)
        {
            int Count=0;
            for (const Point* Tri:{A,B}) for (int I=0;I<3;++I)
            {
                const auto& Q=Tri[I];
                if (Normal(Q)!=Normal(A[0])) return false;
                int J=0;
                for (;J<Count;++J) if (Position(P[J])==Position(Q)) break;
                if (J<Count)
                {
                    if (std::memcmp(&P[J],&Q,sizeof(Q))) return false;
                    continue;
                }
                if (Count==4) return false;
                P[Count++]=Q;
            }
            if (Count!=4) return false;
            std::sort(P,P+4,[](const Point& L,const Point& R)
                {return U(L)==U(R) ? V(L)<V(R) : U(L)<U(R);});
            if (U(P[0])!=U(P[1]) || U(P[2])!=U(P[3]) || U(P[2])-U(P[0])<.6) return false;
            for (int I:{0,2})
            {
                const Vec Drop=Delta(Position(P[I]),Position(P[I+1]));
                if (Drop[2]<31. || std::hypot(Drop[0],Drop[1])>.25 ||
                    V(P[I+1])-V(P[I])<20.) return false;
            }
            Vec Axis=Unit(Cross({0.,0.,1.},Normal(P[0])));
            const Vec Span=Delta(Position(P[2]),Position(P[0]));
            if (std::abs(Dot(Span,Normal(P[0])))>.35 || std::abs(Dot(Span,Axis))<2.) return false;
            Along=Add({},Axis,Dot(Span,Axis)<0. ? -1. : 1.);
            return true;
        }
    };
    struct Boundary
    {
        Vec A{},Direction{};
        double LengthCm=0.;
        double Dist(Vec P) const
        {
            const auto Offset=Delta(P,A);
            return Length(Delta(Offset,Add({},Direction,std::clamp(Dot(Offset,Direction),0.,LengthCm))));
        }
    };

protected:
    struct Layout
    {
        Bond Paint;
        std::vector<Bay> Bays;
        std::vector<Boundary> Borders;
        std::set<double> Levels;
    };

    static bool Survey(const KoopGeometry::View& Source,const KoopTexture::View& Day,bool Palace,
                       std::vector<unsigned char>& Taken,Layout& Wall)
    {
        if (!Wall.Paint.Read(Day,Palace)) return false;
        using Triplet=std::array<Point,3>;
        std::map<Segment,Triplet> Waiting;
        std::map<Segment,std::pair<Point,Point>> Border;
        auto Stone=[](const Point& P)
        {
            return U(P)>2.8 && U(P)<509.2 && V(P)>2.8 && V(P)<253.2 &&
                P.Tags[0]*1024.>78. && P.Tags[0]*1024.<178. &&
                P.Tags[1]*1024.>772. && P.Tags[1]*1024.<895. && std::abs(P.N[2])<.001;
        };
        const std::size_t Expected=Palace ? 144u : 62u;
        for (Id I=0;I<Source.Indices;I+=3)
        {
            if (Taken[I/3]) continue;
            Triplet T{};
            for (Id J=0;J<3;++J) T[J]=Source.At(Source.Index(I+J));
            if (!std::all_of(T.begin(),T.end(),Stone)) continue;
            // The packed triangles need not be consecutive. Only their
            // diagonal crosses both the panel width and its full height.
            int Diagonal=-1;
            for (int J=0;J<3;++J)
            {
                const auto& P=T[J];
                const auto& Q=T[(J+1)%3];
                if (U(P)==U(Q) || std::abs(V(P)-V(Q))<20.) continue;
                if (Diagonal>=0) return false;
                Diagonal=J;
            }
            if (Diagonal<0 || Waiting.size()>Expected) return false;
            Taken[I/3]=1;
            const Vec A=Position(T[Diagonal]),B=Position(T[(Diagonal+1)%3]);
            auto Pair=Waiting.emplace(std::minmax(A,B),T);
            if (Pair.second) continue;
            Bay Section;
            if (Wall.Bays.size()>=Expected || !Section.Read(Pair.first->second.data(),T.data())) return false;
            Waiting.erase(Pair.first);
            Wall.Bays.push_back(Section);
            constexpr int Next[]={1,3,0,2};
            for (int J=0;J<4;++J)
            {
                Point P=Section.P[J],Q=Section.P[Next[J]];
                Wall.Levels.insert(V(P));
                if (Position(Q)<Position(P)) std::swap(P,Q);
                const Segment Edge{Position(P),Position(Q)};
                const auto Item=Border.emplace(Edge,std::make_pair(P,Q));
                if (Item.second) continue;
                const auto& Other=Item.first->second;
                if (std::memcmp(&P,&Other.first,sizeof(P)) || std::memcmp(&Q,&Other.second,sizeof(Q))) continue;
                Border.erase(Item.first);
            }
        }
        if (!Waiting.empty() || Wall.Bays.size()!=Expected || Wall.Levels.size()>36) return false;
        // The palace piers are split at two different spring heights.
        // Follow the combined plane across each internal diagonal while
        // retaining both original jamb vertices on the adjoining arches.
        for (auto& Above:Wall.Bays) if (!Above.Consumed && V(Above.P[1])!=V(Above.P[3]))
        {
            for (auto& Below:Wall.Bays)
            {
                if (&Above==&Below || Below.Stacked || Below.Consumed ||
                    std::memcmp(&Above.P[1],&Below.P[0],sizeof(Point)) ||
                    std::memcmp(&Above.P[3],&Below.P[2],sizeof(Point))) continue;
                Above.Joint[0]=Above.P[1];
                Above.Joint[1]=Above.P[3];
                Above.P[1]=Below.P[1];
                Above.P[3]=Below.P[3];
                Above.Stacked=true;
                Below.Consumed=true;
                break;
            }
        }
        for (const auto& Item:Border)
        {
            const Vec Start=Item.first.first,D=Delta(Item.first.second,Start);
            Wall.Borders.push_back({Start,Unit(D),Length(D)});
        }
        return true;
    }

private:
    static Point Between(const Point& A,const Point& B,double T)
    {
        if (T<=0.) return A;
        if (T>=1.) return B;
        return AtPoint(A,Mix(Position(A),Position(B),T),Blend(A.UV[0],B.UV[0],T),
            Blend(A.UV[1],B.UV[1],T),Blend(A.Tags[0],B.Tags[0],T),Blend(A.Tags[1],B.Tags[1],T));
    }

    // Clip a horizontal cut at the exact jamb, spring or sloping arch.
    // Traverse shared edges in increasing U (vertical edges by V) on
    // both sides, including where the two triangles arrived out of order.
    static bool SectionAt(const Bay& Section,double Y,Point& A,Point& B)
    {
        bool Found=false;
        auto Extend=[&](const Point& P)
        {
            if (!Found || U(P)<U(A)) A=P;
            if (!Found || U(P)>U(B)) B=P;
            Found=true;
        };
        auto Clip=[&](int I,int J)
        {
            const auto& P=Section.P[I];
            const auto& Q=Section.P[J];
            if (V(P)==Y) Extend(P);
            if (V(Q)==Y) Extend(Q);
            if (Y>std::min(V(P),V(Q)) && Y<std::max(V(P),V(Q)))
                Extend(Between(P,Q,(Y-V(P))/(V(Q)-V(P))));
        };
        for (int I:{0,2})
        {
            if (!Section.Stacked) {Clip(I,I+1);continue;}
            const Point& J=Section.Joint[I/2];
            const Point& P=Y<V(J) ? Section.P[I] : J;
            const Point& Q=Y<V(J) ? J : Section.P[I+1];
            if (Y>=V(P) && Y<=V(Q)) Extend(Between(P,Q,(Y-V(P))/(V(Q)-V(P))));
        }
        Clip(0,2);
        Clip(1,3);
        return Found;
    }

    // Every panel crossing this height uses the same list. Across a
    // horizontal atlas seam the upper and lower edges have identical cuts.
    struct CourseLine
    {
        double Y;
        std::vector<double> Cuts;
    };
    static std::vector<CourseLine> Lines(const Layout& Wall,bool Compact)
    {
        auto Levels=Wall.Levels;
        auto Insert=[&](double Y)
        {
            auto Next=Levels.lower_bound(Y);
            if (Next==Levels.end() || Next==Levels.begin() || *Next-Y<.16 || Y-*std::prev(Next)<.16) return;
            Levels.insert(Next,Y);
        };
        for (const auto& Row:Wall.Paint.Rows)
        {
            for (double Y:{Row.Top,Row.Bottom})
            {
                Insert(Y);
                if (!Compact) for (double Offset:{-.88,-.37,.37,.88}) Insert(Y+Offset);
            }
            const int Pieces=Compact ? 2 : int(std::ceil((Row.Bottom-Row.Top)/3.65));
            for (int I=1;I<Pieces;++I) Insert(Blend(Row.Top,Row.Bottom,double(I)/Pieces));
        }
        std::vector<CourseLine> Result;
        for (double Y:Levels)
        {
            std::vector<double> Cuts;
            const auto& Row=Wall.Paint.At(Y);
            if (Y<3.2 || Y>252.8)
            {
                for (double X=12.;X<=508.;X+=Compact ? 38. : 13.) Cuts.push_back(X);
            }
            else
            {
                double Start=3.;
                auto Finish=[&](double X)
                {
                    const int Steps=Compact ? 2 : int(std::ceil((X-Start)/9.));
                    for (int I=1;I<Steps;++I) Cuts.push_back(Blend(Start,X,double(I)/Steps));
                    if (X<509.)
                    {
                        if (Compact) Cuts.push_back(X);
                        else for (double Offset:{-1.45,-.63,0.,.63,1.45}) Cuts.push_back(X+Offset);
                    }
                    Start=X;
                };
                for (double X:Row.Ends) Finish(X);
                Finish(509.);
                // Register the centre of a bed against both rows. An
                // isolated tip from the next bond casts a false glint.
                if (std::abs(Y-Row.Top)<.12 && Y>4.)
                {
                    const auto& Above=Wall.Paint.At(Y-1.);
                    for (double X:Above.Ends)
                    {
                        for (double Offset:{-.63,0.,.63})
                        {
                            if (Compact && Offset!=0.) continue;
                            auto Next=std::lower_bound(Cuts.begin(),Cuts.end(),X+Offset);
                            if ((Next==Cuts.end() || *Next-X-Offset>.26) &&
                                (Next==Cuts.begin() || X+Offset-*std::prev(Next)>.26)) Cuts.insert(Next,X+Offset);
                        }
                    }
                }
            }
            Result.push_back({Y,std::move(Cuts)});
        }
        return Result;
    }

    struct Corner
    {
        Point P;
        Vec Smooth{};
        std::array<float,2> Grain;
    };
    struct Mesh
    {
        std::vector<Boundary> Nearby;
        std::vector<Corner> Points;
        std::vector<Id> Corners;
        using Key=std::array<float,12>;
        std::map<Key,Id> Shared;

        Id AddPoint(const Point& P,Vec Along,const Layout& Wall,bool Outer)
        {
            const Id N=Id(Points.size());
            if (Outer)
            {
                Key K{P.P[0],P.P[1],P.P[2],P.N[0],P.N[1],P.N[2],P.UV[0],P.UV[1],P.Tags[0],P.Tags[1],float(Along[0]),float(Along[1])};
                auto Item=Shared.emplace(K,N);
                if (!Item.second) return Item.first->second;
            }
            const auto Base=Position(P);
            double Height=Wall.Paint.Lift(U(P),V(P));
            double NearEdge=4.;
            for (const auto& Limit:Nearby)
                NearEdge=std::min(NearEdge,Limit.Dist(Base));
            Height*=Ease(.015,4.,NearEdge);
            auto Result=P;
            const auto Raised=Add(Base,Normal(P),Height);
            for (int I=0;I<3;++I) Result.P[I]=float(Raised[I]);
            // The second coordinate follows the downward vertical atlas
            // axis. Stay in the local model frame across every world rebase.
            Points.push_back({Result,{},{float(8192.+Dot(Base,Along)),float(1024.-Base[2])}});
            return N;
        }

        bool Triangle(Id A,Id B,Id C)
        {
            const auto& P=Points[A].P;
            const Vec Origin=Position(P);
            auto To=[&](Id I){return Delta(Position(Points[I].P),Origin);};
            Vec Area=Cross(To(C),To(B));
            if (Dot(Area,Normal(P))<0.)
            {
                std::swap(B,C);
                Area=Add({},Area,-1.);
            }
            if (Dot(Area,Normal(P))<1.e-6) return false;
            const auto FaceNormal=Unit(Area);
            for (Id I:{A,B,C})
            {
                Corners.push_back(I);
                Points[I].Smooth=Add(Points[I].Smooth,FaceNormal);
            }
            return true;
        }

        bool Join(const std::vector<Id>& A,const std::vector<Id>& B)
        {
            std::size_t I=0,J=0;
            while (I+1<A.size() || J+1<B.size())
            {
                auto Span=[&](Id L,Id R)
                {
                    const auto D=Delta(Position(Points[L].P),Position(Points[R].P));
                    return Dot(D,D);
                };
                if (J+1==B.size() || (I+1<A.size() && Span(A[I+1],B[J])<Span(B[J+1],A[I])))
                {
                    if (!Triangle(A[I],B[J],A[I+1])) return false;
                    ++I;
                }
                else
                {
                    if (!Triangle(A[I],B[J],B[J+1])) return false;
                    ++J;
                }
            }
            return true;
        }

        bool Cut(const Bay& Section,const Layout& Wall,const std::vector<CourseLine>& Lines)
        {
            // The falloff reaches only four centimetres. Reject remote
            // edges once per panel before evaluating individual vertices.
            Vec Centre{};
            for (const Point& P:Section.P) Centre=Add(Centre,Position(P),.25);
            double Radius=0.;
            for (const Point& P:Section.P) Radius=std::max(Radius,Length(Delta(Position(P),Centre)));
            if (Section.Stacked) for (const Point& P:Section.Joint)
                Radius=std::max(Radius,Length(Delta(Position(P),Centre)));
            Nearby.clear();
            for (const auto& Limit:Wall.Borders)
                if (Limit.Dist(Centre)<Radius+4.1) Nearby.push_back(Limit);
            std::vector<Id> Last,Strip;
            for (const auto& Line:Lines)
            {
                Point A{},B{};
                if (!SectionAt(Section,Line.Y,A,B)) continue;
                const bool Cap=(V(Section.P[0])==Line.Y && V(Section.P[2])==Line.Y) ||
                    (V(Section.P[1])==Line.Y && V(Section.P[3])==Line.Y);
                Strip.clear();
                Strip.push_back(AddPoint(A,Section.Along,Wall,true));
                if (U(B)>U(A))
                {
                    for (double X:Line.Cuts)
                    {
                        if (X-U(A)<.23 || U(B)-X<.23) continue;
                        const auto P=Between(A,B,(X-U(A))/(U(B)-U(A)));
                        Strip.push_back(AddPoint(P,Section.Along,Wall,Cap));
                    }
                    Strip.push_back(AddPoint(B,Section.Along,Wall,true));
                }
                if (!Last.empty() && !Join(Last,Strip)) return false;
                if (Points.size()>750000 || Corners.size()>3900000) return false;
                Last.swap(Strip);
            }
            return !Last.empty();
        }
    };

protected:
    bool DressWall(const Layout& Wall,bool Compact)
    {
        const auto GridLines=Lines(Wall,Compact);
        Mesh Blocks;
        for (const auto& Section:Wall.Bays)
        {
            if (Section.Consumed) continue;
            if (!Blocks.Cut(Section,Wall,GridLines)) return false;
        }
        const Id Base=Vertices;
        for (auto& Corner:Blocks.Points)
        {
            const auto N=Unit(Corner.Smooth);
            if (Dot(N,Normal(Corner.P))<.65) return false;
            for (int K=0;K<3;++K) Corner.P.N[K]=float(N[K]);
            Place(Corner.P);
            Grain.push_back(Corner.Grain);
        }
        for (std::size_t I=0;I<Blocks.Corners.size();I+=3)
            Face(Base+Blocks.Corners[I],Base+Blocks.Corners[I+1],Base+Blocks.Corners[I+2]);
        return true;
    }

public:
    std::vector<std::array<float,2>> Grain;
};
}
