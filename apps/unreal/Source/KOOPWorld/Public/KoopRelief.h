#pragma once

#include "KoopEdges.h"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

// Optional, visual only. A group of Vista tiles approaches the next
// District while its geometry is still hidden. Never touch a fine mesh,
// a collision surface or the original grid used again on departure.
namespace KoopRelief
{
constexpr double Seconds=.6;

// East and south are metres from the north-west corner of the incoming
// kilometre. The feather touches two 100 m cells outside that square.
// Reserve another travel interval for a fast approach, ignoring eye height.
inline bool Distant(double East,double South,double Speed,double Protected=1000.)
{
    if (!std::isfinite(East) || !std::isfinite(South) || !std::isfinite(Speed) ||
        !std::isfinite(Protected) || Speed<0 || Protected<0) return false;
    return std::max({-East,East-1000.,-South,South-1000.})>=Protected+200.+Speed*Seconds;
}

// A coarse target can miss a narrow ridge or a fitted landmark pad.
// Retain the incoming triangles just for the transition, then release
// this copy. Never store one per resident tile.
struct Heights
{
    KoopEdges::Surface Fine;
    bool Ready=false;
    bool Wet=false;

    bool Read(const KoopGeometry::View& Mesh)
    {
        using namespace KoopEdges;
        Ready=Wet=false;
        if (Mesh.Vertices<4 || Mesh.Vertices>(Side+1)*(Side+1) ||
            !Mesh.Indices || Mesh.Indices>6*Side*Side || Mesh.Indices%3) return false;
        Fine.Points.resize(Mesh.Vertices);
        Fine.Indices.resize(Mesh.Indices);
        std::array<bool,4*Side> Seen{};
        int Found=0;
        for (Index I=0;I<Mesh.Vertices;++I)
        {
            auto& V=Fine.Points[I];
            V=Mesh.At(I);
            if (!(V.P[1]>=0 && V.P[1]<=Side*1000 && V.P[0]<=0 && V.P[0]>=-Side*1000) ||
                !(std::abs(V.P[2])<=1000000)) return false;
            const int X=int(V.P[1]/1000),Z=int(-V.P[0]/1000);
            if (X*1000!=V.P[1] || Z*1000!=-V.P[0]) return false;
            if (!X || !Z || X==Side || Z==Side)
            {
                const auto K=Edge(X,Z);
                if (!Seen[K]) { Seen[K]=true; ++Found; }
            }
            Wet=Wet || V.UV[1]>0 || V.Tags[1]>0;
        }
        if (Found!=4*Side) return false;
        std::int64_t Area=0;
        for (Index I=0;I<Mesh.Indices;I+=3)
        {
            int X[3],Z[3];
            for (int J=0;J<3;++J)
            {
                const auto K=Fine.Indices[I+J]=Mesh.Index(I+J);
                if (K>=Mesh.Vertices) return false;
                const auto& V=Fine.Points[K];
                X[J]=int(V.P[1]/1000);
                Z[J]=int(-V.P[0]/1000);
            }
            // A valid reduction can leave triangles of zero projected area.
            Area+=(Z[1]-Z[0])*(X[2]-X[0])-(X[1]-X[0])*(Z[2]-Z[0]);
        }
        Ready=Area==2*Side*Side;
        return Ready;
    }

    std::size_t Bytes() const
    {
        return sizeof(*this)+Fine.Points.capacity()*sizeof(KoopEdges::Vertex)+
            Fine.Indices.capacity()*sizeof(KoopEdges::Index);
    }
};

// Prepare one Blend per affected Vista, including the outgoing centre.
// Before contains the currently visible fine neighbours. After adds the
// incoming fine grid at its corresponding offset (slot 4 at the centre).
// All nine slots must share one clock. Leave any existing fine tile alone.
class Blend
{
    KoopEdges::Surface Shape;
    std::vector<std::array<float,2>> Endpoints;
    float Peak=0;
    bool Wet=false;

    // Project a current Vista with any existing edge fans onto the 10 m
    // lattice. This also samples the correct diagonal in unmodified cells.
    static bool Project(const KoopEdges::Surface& Old,std::vector<float>& Terrain)
    {
        using namespace KoopEdges;
        Terrain.resize((Side+1)*(Side+1));
        for (std::size_t I=0;I<Old.Indices.size();I+=3)
        {
            int X[3],Z[3];
            double H[3];
            for (int J=0;J<3;++J)
            {
                const auto K=Old.Indices[I+J];
                if (K>=Old.Points.size()) return false;
                const auto& V=Old.Points[K];
                X[J]=int(V.P[1]/1000);
                Z[J]=int(-V.P[0]/1000);
                H[J]=V.P[2];
            }
            const int DX=X[1]-X[0],DZ=Z[1]-Z[0],EX=X[2]-X[0],EZ=Z[2]-Z[0];
            const int D=DZ*EX-DX*EZ;
            if (D<=0) return false;
            const int X0=std::min({X[0],X[1],X[2]}),X1=std::max({X[0],X[1],X[2]});
            const int Z0=std::min({Z[0],Z[1],Z[2]}),Z1=std::max({Z[0],Z[1],Z[2]});
            for (int B=Z0;B<=Z1;++B) for (int A=X0;A<=X1;++A)
            {
                const int U=A-X[0],V=B-Z[0],F=V*EX-U*EZ,G=DZ*U-DX*V;
                if (F<0 || G<0 || F+G>D) continue;
                Terrain[B*(Side+1)+A]=float(((D-F-G)*H[0]+F*H[1]+G*H[2])/D);
            }
        }
        return true;
    }

    // When a side gains a fan, split the previous surface without changing
    // its height. The previous cell centre is on its actual diagonal, or
    // already a fan centre. Use the same increasing coordinates on both
    // sides of each edge so adjacent interpolated heights agree exactly.
    static float Previous(const KoopEdges::Grid& Base,const KoopEdges::Around& Before,
                          const KoopEdges::Surface& Old,int X,int Z)
    {
        using namespace KoopEdges;
        const int I=X/Step,J=Z/Step;
        const auto A=Coarse(I,J),B=A+1,C=A+Width,D=C+1;
        const auto H=[&](Index K){ return Old.Points[K].P[2]; };
        if (!(X%Step || Z%Step)) return H(A);
        if (!X || !Z || X==Side || Z==Side)
        {
            if (const auto* V=Match(Before,X,Z)) return V->P[2];
            const int T=X%Step+Z%Step;
            return ((Step-T)*H(A)+T*H(X%Step?B:C))/Step;
        }
        if ((!I && Match(Before,0,Z)) || (I==Cells-1 && Match(Before,Side,Z)) ||
            (!J && Match(Before,X,0)) || (J==Cells-1 && Match(Before,X,Side)))
            return .25f*(H(A)+H(B)+H(C)+H(D));
        return .5f*(Base.Indices[6*(J*Cells+I)+2]==D ? H(A)+H(D) : H(B)+H(C));
    }

public:
    bool Prepare(const KoopEdges::Grid& Base,const KoopEdges::Around& Before,
                 const KoopEdges::Around& After,const Heights* Centre=nullptr)
    {
        using namespace KoopEdges;
        Endpoints.clear();
        Peak=0;
        Wet=false;
        int Added=0;
        for (int I=0;I<9;++I)
        {
            if (Before[I]==After[I]) continue;
            if (Before[I] || !After[I] || !After[I]->Fine ||
                After[I]->Points.size()!=4*Side) return false;
            ++Added;
        }
        if (Added!=1 || Before[4] || bool(After[4])!=bool(Centre) ||
            (Centre && !Centre->Ready)) return false;
        Surface Old;
        if (Base.Points.size()!=Width*Width || Base.Indices.size()!=6*Cells*Cells) return false;
        for (Index K=0;K<Base.Points.size();++K)
            if (Base.Points[K].P[1]!=float((K%Width)*Step*1000) ||
                Base.Points[K].P[0]!=-float((K/Width)*Step*1000)) return false;
        if (!Old.Build(Base,Before)) return false;
        std::vector<float> Terrain;
        if (Centre)
        {
            if (!Project(Old,Terrain)) return false;
            Shape=Centre->Fine;
        }
        else if (!Shape.Build(Base,After)) return false;
        Endpoints.reserve(Shape.Points.size());
        Wet=Centre && Centre->Wet;
        // Tags[0] alone is distance to any water classification. A high
        // crater can have that tag with neither a lake mesh nor a sea mask.
        for (const auto& V:Old.Points)
            Wet=Wet || V.UV[1]>0 || V.Tags[1]>0;
        for (const auto& V : Shape.Points)
        {
            const int X=int(V.P[1]/1000),Z=int(-V.P[0]/1000);
            const bool Interior=X>0 && X<Side && Z>0 && Z<Side;
            const float From=Centre && Interior ? Terrain[Z*(Side+1)+X] : Previous(Base,Before,Old,X,Z);
            const float To=V.P[2];
            if (!Interior && ((Centre && To!=After[4]->Points[Edge(X,Z)].P[2]) ||
                (Match(Before,X,Z) && From!=To)))
            {
                Endpoints.clear();
                return false;
            }
            Peak=std::max(Peak,std::abs(To-From));
            Wet=Wet || V.UV[1]>0 || V.Tags[1]>0;
            Endpoints.push_back({From,To});
        }
        return true;
    }

    // Skip the whole group for water, an attached skyline or any prop
    // anchored to a moving Vista. A caller can also cancel on a new load.
    bool Clear(bool Occupied) const { return !Endpoints.empty() && !Wet && !Occupied; }
    float PeakCm() const { return Peak; }
    std::size_t Bytes() const
    {
        return sizeof(*this)+Shape.Points.capacity()*sizeof(KoopEdges::Vertex)+
            Shape.Indices.capacity()*sizeof(KoopEdges::Index)+Endpoints.capacity()*sizeof(Endpoints[0]);
    }

    // The result belongs to this Blend. At(0) restores all initial
    // heights even after a reversal. At(1) matches the incoming perimeter.
    const KoopEdges::Surface& At(double Phase)
    {
        const double T=std::isfinite(Phase) ? std::clamp(Phase,0.,1.) : 0.;
        const double A=T*T*(3.-2.*T);
        for (std::size_t I=0;I<Endpoints.size();++I)
        {
            const auto& H=Endpoints[I];
            Shape.Points[I].P[2]=float((1.-A)*H[0]+A*H[1]);
        }
        return Shape;
    }
};
}

