#pragma once

#include "../KOOPWorld/Public/KoopMesh.h"
#include "KwtReader.h"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <unordered_map>
#include <vector>

// DDP_Skin in scripts/blender/gen_ddp.py. Tile boundaries and the two
// dark pixels are part of the original 1024 square day atlas. The lamps
// have a separate, non-linear UV chart. Never reconstruct one from the other.
namespace KoopPlaza
{
using Point = KoopGeometry::Vertex;
using Id = std::uint32_t;

// Read the pattern from the compressed paint. Average over the web
// generator's staggered punches to separate actual holes from grain,
// streaks and compression. Reject a changed atlas layout as a unit.
struct Chart
{
    std::uint16_t Rows[16]{};

    bool Read(const KoopTexture::View& Day)
    {
        *this=Chart{};
        if (!Day.Pixels || Day.Mode!=0 || Day.WrapS || Day.WrapT || Day.Width!=1024 || Day.Height!=1024) return false;
        Chart Next;
        for (int I=0;I<16;++I) for (int J=0;J<16;++J)
        {
            int Totals[2]{},Counts[2]{};
            for (int Y=0;Y<64;++Y) for (int X=0;X<64;++X)
            {
                const int Sample=Day.Pixels[4*((I*64+Y)*1024+J*64+X)+1];
                if ((X<2 || Y<2) && Sample>76) return false;
                if (X<6 || X>58 || Y<6 || Y>58) continue;
                const int U=X%5-2,V=(Y+2*((X/5)%2))%5-2;
                const int Punch=U*U+V*V<3 ? 1 : 0;
                Totals[Punch]+=Sample;
                ++Counts[Punch];
            }
            const double Metal=double(Totals[0])/Counts[0];
            const double Drop=Metal-double(Totals[1])/Counts[1];
            if (Metal<128 || Drop < -6 || (Drop>6 && Drop<25)) return false;
            if (Drop>=25) Next.Rows[I]|=std::uint16_t(1u<<J);
        }
        *this=Next;
        return true;
    }
};

class Shell
{
    // 64 pixels per sheet. Depth in centimetres is an estimate, measured
    // into the surface so the entrance, skyline and collision stay put.
    static constexpr double Pitch=64., Pixels=1024., Depth=1.65;
    static constexpr Id MaxVertices=850000, MaxIndices=4800000;
    std::vector<Point> Points;
    std::vector<float> Freedom;
    std::vector<Id> Corners;
    std::unordered_map<std::uint64_t,Id> Shared;

    static std::uint64_t Edge(Id A,Id B)
    {
        return (std::uint64_t(std::min(A,B))<<32) | std::max(A,B);
    }
    static bool Cap(const Point& V)
    {
        // Lawn borders and the triangulated roof use the one dark texel.
        return std::abs(V.Tags[0]-.01f)<.0001f && std::abs(V.Tags[1]-.01f)<.0001f;
    }
    static float Lerp(float A,float B,double T)
    {
        return float(A+(double(B)-A)*T);
    }
    static bool Valid(const Point& V)
    {
        double Length=0;
        for (int K=0;K<3;++K)
        {
            if (!(std::abs(V.P[K])<50000.f)) return false;
            Length+=double(V.N[K])*V.N[K];
        }
        for (float C:V.Colour) if (!(C>=0.f && C<=1.f)) return false;
        for (float C:V.UV) if (!(std::abs(C)<64.f)) return false;
        return Length>.90 && Length<1.10 && (Cap(V) ||
            (V.Tags[1]>=0.f && V.Tags[1]<=1.f && std::abs(V.UV[0]-2.f*V.Tags[0])<.0001f));
    }

    // Both adjacent faces see exactly the same ascending cuts. Intern
    // their edge crossings before interpolation, including the U,V corners.
    Id Cross(Id A,Id B,int Axis,float Plane)
    {
        const auto Key=Edge(A,B);
        if (const auto It=Shared.find(Key); It!=Shared.end()) return It->second;
        if (Points.size()>=MaxVertices) return MaxVertices;
        const auto& P=Points[A];
        const auto& Q=Points[B];
        const double T=(double(Plane)-P.UV[Axis])/(double(Q.UV[Axis])-P.UV[Axis]);
        Point V;
        for (int K=0;K<3;++K)
        {
            V.P[K]=Lerp(P.P[K],Q.P[K],T);
            V.N[K]=Lerp(P.N[K],Q.N[K],T);
        }
        for (int K=0;K<2;++K)
        {
            V.UV[K]=K==Axis ? Plane : Lerp(P.UV[K],Q.UV[K],T);
            V.Tags[K]=Lerp(P.Tags[K],Q.Tags[K],T);
        }
        for (int K=0;K<4;++K) V.Colour[K]=Lerp(P.Colour[K],Q.Colour[K],T);
        const auto ID=Id(Points.size());
        Shared.emplace(Key,ID);
        Points.push_back(V);
        Freedom.push_back(Lerp(Freedom[A],Freedom[B],T));
        return ID;
    }

    // Intersection of one triangle and an axis-aligned rectangle has
    // at most seven vertices. Split U before V for every source face.
    struct Loop
    {
        std::array<Id,8> Row{};
        int Count=0;
        void Push(Id I)
        {
            if (Count<8) Row[Count++]=I;
        }
    };
    bool Stripe(Loop Poly,int Axis)
    {
        if (Axis==2)
        {
            if (Poly.Count<3 || Corners.size()+3*(Poly.Count-2)>MaxIndices) return false;
            for (int J=2;J<Poly.Count;++J)
                Corners.insert(Corners.end(),{Poly.Row[0],Poly.Row[J-1],Poly.Row[J]});
            return true;
        }
        double Min=64.*Pixels,Max=-64.*Pixels;
        for (int J=0;J<Poly.Count;++J)
        {
            const double X=Points[Poly.Row[J]].UV[Axis]*Pixels;
            Min=std::min(Min,X);
            Max=std::max(Max,X);
        }
        if (Max-Min>3.*Pitch) return false;
        for (double At=Pitch*std::floor(Min/Pitch);At<Max;At+=Pitch)
        {
            for (double Stop:{0.,.5,1.5,2.})
            {
                if (At+Stop<=Min || At+Stop>=Max) continue;
                const float Plane=float((At+Stop)/Pixels);
                Loop Earlier,Later;
                Id A=Poly.Row[Poly.Count-1];
                for (int J=0;J<Poly.Count;++J)
                {
                    const Id B=Poly.Row[J];
                    const double U=Points[A].UV[Axis],V=Points[B].UV[Axis];
                    if ((U<Plane && V>Plane) || (U>Plane && V<Plane))
                    {
                        const Id I=Cross(A,B,Axis,Plane);
                        if (I==MaxVertices) return false;
                        Earlier.Push(I);
                        Later.Push(I);
                    }
                    if (V<=Plane) Earlier.Push(B);
                    if (V>=Plane) Later.Push(B);
                    A=B;
                }
                if (Earlier.Count>=8 || Later.Count>=8 || Later.Count<3 || !Stripe(Earlier,Axis+1)) return false;
                Poly=Later;
            }
        }
        return Stripe(Poly,Axis+1);
    }

    static double Inset(double X)
    {
        const double R=X*Pixels-Pitch*std::floor(X*Pixels/Pitch);
        return std::clamp(2.*std::min(R,2.-R),0.,1.);
    }

    // Bisect only the edges cut by a folded neighbour. Reuse those exact
    // points, including cuts on shorter edges, so the change in density never
    // leaves a T junction. Three edges, two axes, three pitches, four cuts.
    bool Stitch(Id A,Id B,Id C,int Budget=72)
    {
        for (int I=0;I<3;++I)
        {
            if (const auto It=Shared.find(Edge(A,B)); It!=Shared.end())
            {
                const Id Cut=It->second;
                return Budget>0 && Stitch(A,Cut,C,Budget-1) && Stitch(Cut,B,C,Budget-1);
            }
            const Id Next=A;
            A=B; B=C; C=Next;
        }
        if (Corners.size()+3>MaxIndices) return false;
        Corners.insert(Corners.end(),{A,B,C});
        return true;
    }

    bool Build(const KoopGeometry::View& Source,bool Compact)
    {
        if (Source.Vertices<3 || Source.Vertices>42000 || Source.Indices>220000 || Source.Indices<3)
            return false;
        float Low[3]{},High[3]{};
        Freedom.resize(Source.Vertices,1.f);
        for (Id I=0;I<Source.Vertices;++I)
        {
            auto V=Source.At(I);
            if (!Valid(V)) return false;
            if (Cap(V)) Freedom[I]=0.f;
            for (int K=0;K<3;++K)
            {
                Low[K]=I ? std::min(Low[K],V.P[K]) : V.P[K];
                High[K]=I ? std::max(High[K],V.P[K]) : V.P[K];
            }
            Points.push_back(V);
        }
        for (Id T=0;T<Source.Indices;T+=3)
        {
            const Id I=Source.Index(T),J=Source.Index(T+1),K=Source.Index(T+2);
            if (I==J || J==K || I==K || Cap(Points[I])!=Cap(Points[J]) || Cap(Points[J])!=Cap(Points[K])) return false;
            for (auto Key:{Edge(I,J),Edge(J,K),Edge(K,I)}) if (++Shared[Key]>2) return false;
        }
        // Lock the entire open perimeter: doors, planters, roof boundary
        // and wrap seam. An interpolated point on a locked edge stays locked.
        for (const auto& E:Shared) if (E.second==1)
        {
            Freedom[Id(E.first>>32)]=0.f;
            Freedom[Id(E.first)]=0.f;
        }
        Shared.clear();
        std::vector<Id> Flat;
        for (Id T=0;T<Source.Indices;T+=3)
        {
            const Id I=Source.Index(T),J=Source.Index(T+1),K=Source.Index(T+2);
            // Entirely above the entrance, keep shading both charts
            // on the original panel without manufacturing extra joints.
            if (Compact && (Cap(Points[I]) ||
                std::min({Points[I].P[2],Points[J].P[2],Points[K].P[2]})>=700.f)) Flat.push_back(T);
            else if (!Stripe({{I,J,K},3},Cap(Points[I]) ? 2 : 0)) return false;
        }
        for (Id T:Flat)
            if (!Stitch(Source.Index(T),Source.Index(T+1),Source.Index(T+2))) return false;
        std::unordered_map<std::uint64_t,Id>().swap(Shared);
        bool Moved=false;
        for (Id I=0;I<Points.size();++I)
        {
            auto& V=Points[I];
            // Apply the fade at the final cut, not at the endpoints of a
            // long source triangle. Up to 5 m the depth is identical.
            const double Scale=Compact ? std::clamp((700.-V.P[2])/200.,0.,1.) : 1.;
            const double D=Depth*Scale*Freedom[I]*std::max(Inset(V.UV[0]),Inset(V.UV[1]));
            const double L=std::sqrt(double(V.N[0])*V.N[0]+double(V.N[1])*V.N[1]+double(V.N[2])*V.N[2]);
            if (!(L>.25)) return false;
            if (D>.25) Moved=true;
            for (int K=0;K<3;++K)
            {
                V.P[K]=float(V.P[K]-V.N[K]*D/L);
                if (V.P[K]<Low[K] || V.P[K]>High[K]) return false;
                if (I>=Source.Vertices) V.N[K]=float(V.N[K]/L);
            }
        }
        std::vector<float>().swap(Freedom);
        Vertices=Id(Points.size());
        Indices=Id(Corners.size());
        return Moved && Vertices>Source.Vertices && Indices>Source.Indices;
    }

public:
    Id Vertices=0,Indices=0;
    bool Form(const KoopGeometry::View& Source,bool Compact=false)
    {
        *this=Shell{};
        if (Build(Source,Compact)) return true;
        *this=Shell{};
        return false;
    }
    Id Index(Id At) const {return Corners[At];}
    Point At(Id I) const {return Points[I];}
};
}
