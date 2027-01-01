#pragma once

#include "KoopMesh.h"
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

// Stitch only the relief. Its 100 m grid is disposable. A 10 m source
// edge is shared by the district and street passes and never moves.
// All calculations use local centimetres and game axes east and south.
namespace KoopEdges
{
using Vertex = KoopGeometry::Vertex;
using Index = std::uint32_t;
constexpr int Side=100, Step=10, Cells=Side/Step, Width=Cells+1;
constexpr Index Coarse(int X,int Z) { return Index(Z*Width+X); }
constexpr Index Edge(int X,int Z)
{
    return Z==0 ? X : X==Side ? Side+Z : Z==Side ? 3*Side-X : 4*Side-Z;
}
inline void Place(Vertex& V,int X,int Z)
{
    V.P[0]=float(-Z*1000);
    V.P[1]=float(X*1000);
}

struct Grid
{
    bool Fine=false;
    std::vector<Vertex> Points;
    std::vector<Index> Indices;

    bool Read(const KoopGeometry::View& Mesh,bool bDetail)
    {
        Fine=bDetail;
        if (!Fine)
        {
            if (Mesh.Vertices!=Width*Width || Mesh.Indices!=6*Cells*Cells) return false;
            Points.resize(Mesh.Vertices);
            for (Index I=0;I<Mesh.Vertices;++I)
            {
                const auto V=Mesh.At(I);
                if (V.P[1]!=float((I%Width)*Step*1000) || V.P[0]!=-float((I/Width)*Step*1000)) return false;
                Points[I]=V;
            }
            Indices.resize(Mesh.Indices);
            for (Index I=0;I<Mesh.Indices;++I) Indices[I]=Mesh.Index(I);
            return true;
        }
        Points.resize(4*Side);
        int Count=0;
        std::array<bool,4*Side> Found{};
        for (Index I=0;I<Mesh.Vertices;++I)
        {
            const auto V=Mesh.At(I);
            if (V.P[1]<0 || V.P[1]>Side*1000 || -V.P[0]<0 || -V.P[0]>Side*1000) continue;
            const int X=int(V.P[1]/1000.f),Z=int(-V.P[0]/1000.f);
            if ((X!=0 && X!=Side && Z!=0 && Z!=Side) ||
                V.P[1]!=X*1000 || V.P[0]!=-Z*1000) continue;
            const Index Slot=Edge(X,Z);
            if (!Found[Slot]) { Points[Slot]=V; Found[Slot]=true; ++Count; }
        }
        return Count==4*Side;
    }
};

using Around=std::array<const Grid*,9>;
inline const Vertex* Match(const Around& Neighbours,int X,int Z)
{
    // North, then west wins ties at a corner. Every adjacent coarse tile
    // sees the same winner regardless of load order, even on a diagonal.
    for (int J=-1;J<=1;++J) for (int I=-1;I<=1;++I)
    {
        const Grid* Source=Neighbours[(J+1)*3+I+1];
        if (!Source || !Source->Fine || Source->Points.size()!=4*Side) continue;
        const int A=X-I*Side,B=Z-J*Side;
        if (A<0 || A>Side || B<0 || B>Side || (A!=0 && A!=Side && B!=0 && B!=Side)) continue;
        return &Source->Points[Edge(A,B)];
    }
    return nullptr;
}
inline Vertex OnEdge(const Vertex& From,int X,int Z)
{
    Vertex V=From;
    Place(V,X,Z);
    // A distant tile has no water geometry. Never extend a wet mask from
    // a single shoreline vertex across an entire relief triangle.
    V.UV[0]=V.UV[1]=0;
    return V;
}
struct Surface
{
    std::vector<Vertex> Points;
    std::vector<Index> Indices;

    bool Build(const Grid& Base,const Around& Neighbours)
    {
        if (Base.Fine || Base.Points.size()!=Width*Width || Base.Indices.size()!=6*Cells*Cells)
            return false;
        Points=Base.Points;
        Points.reserve(Width*Width+4*Side);
        Indices.clear();
        Indices.reserve(6*Cells*Cells+12*Side);
        for (int Z=0;Z<=Cells;++Z) for (int X=0;X<=Cells;++X)
        {
            Vertex& V=Points[Coarse(X,Z)];
            if (const auto* P=Match(Neighbours,X*Step,Z*Step))
            {
                V=OnEdge(*P,X*Step,Z*Step);
                continue;
            }
            // Feather the residual over the next land sample. On a shared
            // coarse edge both tiles see exactly the same two corner deltas.
            float Adjustment=0;
            int Taps=0;
            auto Apply=[&](int A,int B)
            {
                if (const auto* P=Match(Neighbours,A*Step,B*Step))
                {
                    Adjustment+=P->P[2]-Base.Points[Coarse(A,B)].P[2];
                    ++Taps;
                }
            };
            if (X==1) Apply(0,Z);
            if (X==Cells-1) Apply(Cells,Z);
            if (Z==1) Apply(X,0);
            if (Z==Cells-1) Apply(X,Cells);
            if (Taps) V.P[2]+=.30f*Adjustment/Taps;
        }
        for (int Z=0;Z<Cells;++Z) for (int X=0;X<Cells;++X)
        {
            const int East=X*Step,South=Z*Step;
            const Index A=Coarse(X,Z),B=A+1,C=A+Width,D=C+1;
            const bool Sides[4]={
                X==0 && Match(Neighbours,0,South+Step/2),
                Z==Cells-1 && Match(Neighbours,East+Step/2,Side),
                X==Cells-1 && Match(Neighbours,Side,South+Step/2),
                Z==0 && Match(Neighbours,East+Step/2,0)
            };
            if (!(Sides[0]||Sides[1]||Sides[2]||Sides[3]))
            {
                const auto Start=Base.Indices.begin()+6*(Z*Cells+X);
                Indices.insert(Indices.end(),Start,Start+6);
                continue;
            }
            // Fan from inside the cell so a corner can be refined on both
            // sides. Never leave a long edge over nine unreferenced points.
            Vertex Middle=Points[A];
            Place(Middle,East+Step/2,South+Step/2);
            Middle.P[2]=.25f*(Points[A].P[2]+Points[B].P[2]+Points[C].P[2]+Points[D].P[2]);
            for (int I=0;I<4;++I)
                Middle.Colour[I]=.25f*(Points[A].Colour[I]+Points[B].Colour[I]+
                    Points[C].Colour[I]+Points[D].Colour[I]);
            const Index Centre=Index(Points.size());
            Points.push_back(Middle);
            Index Last=A;
            auto Face=[&](Index Next)
            {
                Indices.insert(Indices.end(),{Centre,Last,Next});
                Last=Next;
            };
            constexpr int DX[]={0,1,0,-1}, DZ[]={1,0,-1,0};
            const Index Corners[]={A,C,D,B,A};
            for (int I=0;I<4;++I)
            {
                if (Sides[I]) for (int J=1;J<Step;++J)
                {
                    const int U=int(Corners[I]%Width)*Step+DX[I]*J;
                    const int V=int(Corners[I]/Width)*Step+DZ[I]*J;
                    const Vertex* Exact=Match(Neighbours,U,V);
                    if (!Exact) return false;
                    Points.push_back(OnEdge(*Exact,U,V));
                    Face(Index(Points.size()-1));
                }
                Face(Corners[I+1]);
            }
        }
        return true;
    }
};
}
