#pragma once
#include "KoopShrinePieces.h"
#include <map>

// Fit only the five-face, open-bottom flagstone beds from build_bakseok_grid.
// The gallery, raised path, landings and stairs have different edge profiles.
namespace KoopJeongjeon
{
struct Bed
{
    struct Wall
    {
        Point Paint{};
        Vec Start{},End{};

        double Bottom(Vec P) const
        {
            // Keep both quantized foot heights. On some stones they
            // straddle a step of the web model's position grid.
            const int Axis=Start[0]==End[0] ? 1 : 0;
            const double T=(P[Axis]-Start[Axis])/(End[Axis]-Start[Axis]);
            return Start[2]+T*(End[2]-Start[2]);
        }
    };
    Vec Low{},High{};
    Point Top{};
    Wall Sides[4]{};
    bool Join[4]{};
    int Rows=0,Columns=0;

    Vec Corner(int K) const
    {
        return {K==1 || K==2 ? High[0] : Low[0],K>=2 ? High[1] : Low[1],High[2]};
    }
};

// The broad web joints show the mortar bed from a distance. Reduce a
// joint only where the entire edge faces paving on the same terrace.
// Leave the outside, every opening and the edges at the steps in place.
inline void FitJoints(std::vector<Bed>& Beds)
{
    for (auto& B:Beds) for (int K=0;K<4;++K)
    {
        const int Along=K%2,Axis=1-Along;
        const bool Positive=K==1 || K==2;
        std::vector<std::pair<double,double>> Runs;
        for (const auto& Other:Beds)
        {
            if (Other.High[2]!=B.High[2]) continue;
            const double Gap=Positive ? Other.Low[Axis]-B.High[Axis] : B.Low[Axis]-Other.High[Axis];
            const double A=std::max(B.Low[Along],Other.Low[Along]);
            const double Z=std::min(B.High[Along],Other.High[Along]);
            if (Gap>7.1 && Gap<8.9 && Z>A) Runs.emplace_back(A,Z);
        }
        std::sort(Runs.begin(),Runs.end());
        double End=B.Low[Along];
        for (const auto& Run:Runs)
        {
            if (Run.first>End+8.9) break;
            End=std::max(End,Run.second);
        }
        B.Join[K]=End+8.9>=B.High[Along];
    }
    constexpr double Lip=3.23;
    for (auto& B:Beds)
    {
        if (B.Join[0]) B.Low[1]-=Lip;
        if (B.Join[1]) B.High[0]+=Lip;
        if (B.Join[2]) B.High[1]+=Lip;
        if (B.Join[3]) B.Low[0]-=Lip;
        for (int K=0;K<4;++K)
        {
            auto& S=B.Sides[K];
            S.Start[K%2]=B.Low[K%2];
            S.End[K%2]=B.High[K%2];
        }
    }
}

inline bool FindBeds(const View& Source,std::vector<Bed>& Beds,std::vector<bool>& Taken)
{
    using namespace KoopGate;
    using Edge=std::pair<Vec,Vec>;
    struct Side {Bed::Wall Wall;Id Piece;};
    auto Key=[](Vec A,Vec B)->Edge {return A<B ? Edge{A,B} : Edge{B,A};};
    std::map<Edge,Side> Edges;
    const auto Parts=Pieces(Source);
    for (Id I=0;I<Parts.size();++I)
    {
        const auto& P=Parts[I];
        if (P.Points.size()!=4 || P.Faces.size()!=2) continue;
        const Point A=Source.At(P.Points[0]);
        if (std::abs(A.N[2])>.001f) continue;
        Vec L=Position(A),H=L;
        for (Id J:P.Points)
        {
            const Vec V=Position(Source.At(J));
            for (int K=0;K<3;++K) { L[K]=std::min(L[K],V[K]); H[K]=std::max(H[K],V[K]); }
        }
        // The 3.8 cm web skirt is quantized with the rest of the complex.
        if (std::abs(H[2]-L[2]-3.8)>.75 || (L[0]!=H[0] && L[1]!=H[1]) ||
            std::max(H[0]-L[0],H[1]-L[1])<28.) continue;
        L[2]=H[2];
        Vec Foot[2]={L,H};
        unsigned Mask=0;
        for (Id J:P.Points)
        {
            Vec V=Position(Source.At(J));
            const double Z=V[2];
            V[2]=H[2];
            if (V!=L && V!=H) return false;
            const int K=V==L ? 0 : 1;
            if (Z!=H[2]) Foot[K][2]=Z;
            Mask|=1u<<(2*K+(Z==H[2]));
        }
        if (Mask!=15 || !Edges.emplace(Key(L,H),Side{{A,Foot[0],Foot[1]},I}).second) return false;
    }

    auto Take=[&](const Part& P)
    {
        for (Id T:P.Faces) Taken[T/3]=true;
    };
    std::size_t Cells=0;
    for (const auto& P:Parts)
    {
        if (P.Points.size()!=4 || P.Faces.size()!=2) continue;
        Bed B;
        B.Top=Source.At(P.Points[0]);
        if (B.Top.N[2]<.999f) continue;
        B.Low=B.High=Position(B.Top);
        for (Id J:P.Points)
        {
            const Vec V=Position(Source.At(J));
            for (int K=0;K<3;++K)
            {
                B.Low[K]=std::min(B.Low[K],V[K]);
                B.High[K]=std::max(B.High[K],V[K]);
            }
        }
        if (B.Low[2]!=B.High[2]) continue;
        const Side* Match[4]{};
        int Count=0;
        for (int K=0;K<4;++K)
        {
            const auto It=Edges.find(Key(B.Corner(K),B.Corner((K+1)%4)));
            if (It!=Edges.end()) { Match[K]=&It->second; ++Count; }
        }
        if (!Count) continue;
        if (Count!=4) return false;
        for (int K=0;K<4;++K)
        {
            const Vec A=B.Corner(K),D=Delta(B.Corner((K+1)%4),A);
            const auto& S=*Match[K];
            if (Taken[Parts[S.Piece].Faces[0]/3] || S.Wall.Bottom(A)!=Match[(K+3)%4]->Wall.Bottom(A) ||
                Dot(Normal(S.Wall.Paint),Unit({D[1],-D[0],0.}))<.999 ||
                std::none_of(P.Points.begin(),P.Points.end(),[&](Id J){return Position(Source.At(J))==A;}))
                return false;
            B.Sides[K]=S.Wall;
            Take(Parts[S.Piece]);
        }
        const Vec Size=Delta(B.High,B.Low);
        if (Size[0]<28. || Size[1]<28. || Size[0]>600. || Size[1]>600.) return false;
        // Reference spacing from the Jongmyo Samdo survey. The subdivisions
        // on these terraces are an estimate inside the original clipped beds.
        B.Rows=std::max(1,int(std::lround(Size[0]/46.)));
        B.Columns=std::max(1,int(std::lround(Size[1]/65.)));
        Cells+=B.Rows*B.Columns;
        if (Cells>16000 || Beds.size()>=768) return false;
        Take(P);
        Beds.push_back(B);
    }
    return !Beds.empty();
}
}
