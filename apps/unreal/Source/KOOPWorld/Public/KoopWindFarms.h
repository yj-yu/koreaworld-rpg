#pragma once

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstring>

// public/nature/wind-farms.js controls and render limits. The gameplay
// collider, source rotations, wind and clock remain in the original game.
namespace KoopWindFarms
{
constexpr double Turn=6.28318530717958647692,Seen=11000.,Fine=900.;
constexpr int Classes=8,Most=112,Close=5;

struct Weather
{
    double Ms=-1.;
    float Tip=0.f,Heading=0.f; // m/s, turns from +south in the source axes
    bool Valid() const
    {
        return Ms>=0. && Ms<=9.e15 && Tip>=.8f && Tip<=80.f && Heading>=-.5f && Heading<=1.5f;
    }
    bool Open(const std::uint8_t* P,std::size_t Size)
    {
        *this=Weather{};
        if (!P || Size!=16) return false;
        Weather W;
        std::memcpy(&W.Ms,P,8);
        std::memcpy(&W.Tip,P+8,4);
        std::memcpy(&W.Heading,P+12,4);
        if (!W.Valid()) return false;
        *this=W;
        return true;
    }
};

struct Dimensions
{
    float Hub=0,Radius=0;
    bool Valid() const { return Hub>=30.f && Hub<=120.f && Radius>=15.f && Radius<=80.f; }
};
using Sizes=std::array<Dimensions,Classes>;

struct Motor
{
    double Last=0.,Yaw=0.;
    bool Started=false;
    float Spin[Classes]{};
    bool Advance(const Weather& W,const Sizes& S)
    {
        if (!W.Valid()) return false;
        const double Goal=double(W.Heading)*Turn;
        if (!Started) { Yaw=Goal; Started=true; }
        // The source advances once per visible render. The near and far
        // batches share the same angles, including on a tier transition.
        const double Dt=std::min(.1,(W.Ms-Last)*.001);
        if (Dt<=.001) return false;
        Last=W.Ms;
        for (int I=0;I<Classes;++I)
            if (S[I].Valid())
                Spin[I]=float(std::fmod(Spin[I]+double(W.Tip)/S[I].Radius*Dt,Turn));
        double D=std::fmod(Goal-Yaw,Turn);
        if (D>Turn*.5) D-=Turn;
        if (D<-Turn*.5) D+=Turn;
        Yaw+=std::clamp(D,-.02*Dt,.02*Dt);
        return true;
    }
    static bool Flash(double Ms,double Glow)
    {
        return Glow>.4 && Ms>=0. && std::fmod(Ms,3000.)<1100.;
    }
};

struct Site
{
    double N=0.,E=0.,Up=0.; // global metres in engine axes
    float Phase=0.f;
    int Index=0,Class=0,Sea=0,Priority=0;
    bool Valid() const
    {
        return std::abs(N)<=2.e6 && std::abs(E)<=2.e6 && Up>=-500. && Up<=5000. &&
            Phase>=0.f && Phase<=float(Turn) && Index>=0 && Index<4096 &&
            Class>=0 && Class<Classes && (Sea==0 || (Sea==1 && Up>=0. && Up<=1.)) &&
            Priority>=0 && Priority<=2;
    }
    bool Same(const Site& B) const
    {
        return N==B.N && E==B.E && Up==B.Up && Index==B.Index && Phase==B.Phase &&
            Class==B.Class && Sea==B.Sea;
    }
};

// The ninth field is optional and presentation-only. Reject a correction
// for an offshore or already resolved foundation, and reject malformed
// indices before any floating point to integer conversion.
inline bool Decode(const double* V,int Length,int TX,int TZ,Site& Out)
{
    if (!V || (Length!=8 && Length!=9)) return false;
    for (int I=0;I<Length;++I) if (!std::isfinite(V[I])) return false;
    const auto Integer=[](double X,int End) {return X>=0. && X<End && X==std::floor(X);};
    if (!Integer(V[0],4096) || !Integer(V[4],Classes) || !Integer(V[5],2) || !Integer(V[7],2) ||
        V[1]>Seen*100. || V[1]<-(Seen+1000.)*100. || V[2]<-Seen*100. || V[2]>(Seen+1000.)*100. ||
        V[3]<-50000. || V[3]>500000. || V[6]<0. || V[6]>float(Turn) ||
        (Length==9 && (V[5]!=0. || V[7]!=0.))) return false;
    Site S{V[1]*.01-TZ*1000.,V[2]*.01+TX*1000.,V[Length==9?8:3]*.01,float(V[6]),
        int(V[0]),int(V[4]),int(V[5]),V[7]==1.?2:Length==9?1:0};
    if (!S.Valid()) return false;
    Out=S;
    return true;
}

// The interior of a District can differ from the source overview. On
// an actual tier change, read the first (ground) section once at the
// turbine's local north/east. No trace, collision or new DEM request.
template<class TVertices,class TIndices>
inline bool Surface(const TVertices& V,const TIndices& I,double North,double East,double& Height)
{
    for (int J=0;J+2<I.Num();J+=3)
    {
        const auto& A=V[I[J]].Position;
        const auto& B=V[I[J+1]].Position;
        const auto& C=V[I[J+2]].Position;
        if ((A.X<North && B.X<North && C.X<North) || (A.X>North && B.X>North && C.X>North) ||
            (A.Y<East && B.Y<East && C.Y<East) || (A.Y>East && B.Y>East && C.Y>East)) continue;
        const double X=North-A.X,Y=East-A.Y,BX=B.X-A.X,BY=B.Y-A.Y,CX=C.X-A.X,CY=C.Y-A.Y;
        const double Det=BX*CY-BY*CX;
        if (std::abs(Det)<.0001) continue;
        const double U=(X*CY-Y*CX)/Det,W=(Y*BX-X*BY)/Det;
        if (U<-.000001 || W<-.000001 || U+W>1.000001) continue;
        const double H=(A.Z+(B.Z-A.Z)*U+(C.Z-A.Z)*W)*.01;
        if (!(H>=-500. && H<=5000.)) continue;
        Height=H;
        return true;
    }
    return false;
}

struct Selection
{
    Site Items[Most]{};
    double Squared[Most]{};
    int Count=0,NearCount=0;

    // Stable catalogue ordinal breaks exact ties just like JS's stable
    // distance sort. One regional view may overlap its eight neighbours.
    void Add(const Site& S,double N,double E)
    {
        const double X=S.E-E,Z=S.N-N,D=X*X+Z*Z;
        if (!(D<Seen*Seen) || !S.Valid()) return;
        for (int K=0;K<Count;++K) if (S.Index==Items[K].Index)
        {
            if (S.N==Items[K].N && S.E==Items[K].E && S.Priority>Items[K].Priority) Items[K]=S;
            return;
        }
        int I=0;
        while (I<Count && (D>Squared[I] || (D==Squared[I] && S.Index>Items[I].Index))) ++I;
        if (I>=Most) return;
        if (Count<Most) ++Count;
        for (int K=Count-1;K>I;--K) { Items[K]=Items[K-1];Squared[K]=Squared[K-1]; }
        Items[I]=S;Squared[I]=D;
        NearCount=0;
        while (NearCount<std::min(Count,Close) && Squared[NearCount]<Fine*Fine) ++NearCount;
    }
};
}
