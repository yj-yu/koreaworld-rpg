#pragma once
#include "KoopFrame.h"
#include <initializer_list>

// KAM1 stores immutable, authored geometry once in the scope of the local
// session. ACT1 contains only the current transforms and blend weights.
// No timetable, collision, skill, identity or texture lookup is made here.
namespace KoopActivity
{
using KoopLive::U32;
using KoopLive::Byte;
using P=KoopLive::Position;
using Vertex=KoopGeometry::Vertex;
inline constexpr U32 ShapeLimit=4u*1024*1024, MaxVertices=240000, MaxIndices=1440000;
template<class Value> inline Value Read(const Byte* At)
{
    Value V;
    std::memcpy(&V,At,sizeof(V));
    return V;
}
inline P Add(P A,P B) { return {A.X+B.X,A.Y+B.Y,A.Z+B.Z}; }
inline P Scale(P A,float V) { return {A.X*V,A.Y*V,A.Z*V}; }
inline P Cross(P A,P B) { return {A.Y*B.Z-A.Z*B.Y,A.Z*B.X-A.X*B.Z,A.X*B.Y-A.Y*B.X}; }
inline bool Range(P A,float Min,float Max)
{
    return A.X>=Min && A.X<=Max && A.Y>=Min && A.Y<=Max && A.Z>=Min && A.Z<=Max;
}
inline P Unit(P A)
{
    const float K=KoopLive::Dot(A,A);
    return K>0.f ? Scale(A,1.f/std::sqrt(K)) : P{0,0,1};
}
struct Affine
{
    P X,Y,Z,Delta;
    bool Valid() const
    {
        return Range(Delta,-4096,4096) && Range(X,-256,256) && Range(Y,-256,256) &&
            Range(Z,-256,256) && KoopLive::Dot(X,Cross(Y,Z))>1.e-15f;
    }
    P Vector(P V) const { return Add(Add(Scale(X,V.X),Scale(Y,V.Y)),Scale(Z,V.Z)); }
    P Point(P V) const { return Add(Vector(V),Delta); }
    // For a positive determinant the cofactors point in the inverse
    // transpose direction. Normalize after transforming the final normal.
    Affine Normals() const { return {Cross(Y,Z),Cross(Z,X),Cross(X,Y),{}}; }
};
struct Pose { Affine Model; P Tint; };
static_assert(sizeof(Affine)==48 && sizeof(Pose)==60,"Unexpected activity transform size");
struct Group
{
    U32 Id=0,Count=0,Bones=0,Targets=0;
    const Byte *Actors=nullptr,*Rig=nullptr,*Weights=nullptr;
    Pose At(U32 I) const { return I<Count ? Read<Pose>(Actors+60*I) : Pose{}; }
    Affine Joint(U32 I) const { return I<Bones ? Read<Affine>(Rig+48*I) : Affine{}; }
    float Weight(U32 I) const { return I<Targets ? Read<float>(Weights+4*I) : 0.f; }
};
struct Batch
{
    const Byte* Source=nullptr;
    U32 Length=0,Count=0;
    Group Groups[64]{};
    bool Open(const Byte* Data,U32 Size)
    {
        *this=Batch{};
        if (!Data || !Size || Size>160*1024) return false;
        Batch Next;
        Next.Source=Data;Next.Length=Size;
        U32 Total=0;
        for (U32 Off=0;Off<Size;)
        {
            if (Next.Count>=64 || Size-Off<16) return false;
            Group& G=Next.Groups[Next.Count++];
            G.Id=Read<U32>(Data+Off);
            G.Count=Read<U32>(Data+Off+4);
            G.Bones=Read<U32>(Data+Off+8);
            G.Targets=Read<U32>(Data+Off+12);
            if (!G.Id || G.Id>0x7fffffffu || !G.Count || G.Count>2048-Total || G.Bones>64 || G.Targets>16)
                return false;
            const U32 Step=16+G.Count*60+G.Bones*48+G.Targets*4;
            if (Step>Size-Off) return false;
            Total+=G.Count;
            G.Actors=Data+Off+16;
            G.Rig=G.Actors+G.Count*60;
            G.Weights=G.Rig+G.Bones*48;
            for (U32 I=0;I<G.Count;++I)
            {
                const auto A=G.At(I);
                if (!A.Model.Valid() || !Range(A.Tint,0,4)) return false;
            }
            for (U32 I=0;I<G.Bones;++I) if (!G.Joint(I).Valid()) return false;
            for (U32 I=0;I<G.Targets;++I) if (!(std::abs(G.Weight(I))<=4.f)) return false;
            Off+=Step;
        }
        *this=Next;
        return true;
    }
};
struct Skin { Byte Joint[4]; float Weight[4]; };
struct Basis { P At,Normal,Colour; };
struct Change { P At,Normal; };
static_assert(sizeof(Basis)==36 && sizeof(Skin)==20 && sizeof(Change)==24,"Unexpected activity vertex size");
struct Shape
{
    const Byte* Points=nullptr;
    const Byte* Triangles=nullptr;
    U32 Vertices=0,Indices=0,Bones=0,Targets=0,Stride=0;
    bool Flat=false,Double=false;
    U32 Index(U32 I) const { return I<Indices ? Read<U32>(Triangles+I*4) : 0; }
    U32 DrawVertices() const { return Flat?Indices:Vertices; }
    U32 DrawIndices() const { return Double?2*Indices:Indices; }
    // Only a close sports uniform can contain the entire stage rig.
    // Live activities retain the 4 MiB / 64 joint limits.
    bool Open(const Byte* Source,std::size_t Size,bool Field=false)
    {
        *this=Shape{};
        if (!Source || Size<32 || Size>(Field ? 7u*1024*1024 : ShapeLimit) || Read<U32>(Source)!=0x314d414b ||
            Read<U32>(Source+28)!=0) return false;
        const U32 N=Read<U32>(Source+4),M=Read<U32>(Source+8),B=Read<U32>(Source+12),
            D=Read<U32>(Source+16),Flags=Read<U32>(Source+20),W=Read<U32>(Source+24);
        if (N<3 || M<3 || M%3 ||
            (Field ? N>100000 || M>420000 || B!=66 || D || Flags :
                     N>65536 || M>300000 || B>64 || D>16 || Flags>3) ||
            W!=9+(B?5u:0u)+6*D || Size!=32+4*(N*W+M)) return false;
        const Byte* Base=Source+32;
        for (U32 I=0;I<N;++I)
        {
            const Byte* Row=Base+4*I*W;
            const Basis V=Read<Basis>(Row);
            if (!Range(V.At,-65536,65536) || !Range(V.Normal,-2,2) || !Range(V.Colour,0,4)) return false;
            Row+=sizeof(Basis);
            if (B)
            {
                const auto S=Read<Skin>(Row);
                float Sum=0;
                for (U32 J=0;J<4;++J)
                {
                    if (S.Joint[J]>=B || !KoopLive::Level(S.Weight[J])) return false;
                    Sum+=S.Weight[J];
                }
                if (std::abs(Sum-1.f)>.0001f) return false;
                Row+=sizeof(Skin);
            }
            for (U32 J=0;J<D;++J)
            {
                const auto Delta=Read<Change>(Row+J*sizeof(Change));
                if (!Range(Delta.At,-131072,131072) || !Range(Delta.Normal,-4,4)) return false;
            }
        }
        const Byte* Idx=Base+4*N*W;
        for (U32 I=0;I<M;++I) if (Read<U32>(Idx+4*I)>=N) return false;
        Vertices=N;Indices=M;Bones=B;Targets=D;Stride=4*W;
        Points=Base;Triangles=Idx;Flat=(Flags&2)!=0;Double=(Flags&1)!=0;
        return true;
    }
    bool Reserve(const Group& G,U32& N,U32& M) const
    {
        if (!Points || !G.Count || G.Count>2048 || G.Bones!=Bones || G.Targets!=Targets ||
            N>MaxVertices || M>MaxIndices || DrawVertices()>(MaxVertices-N)/G.Count ||
            DrawIndices()>(MaxIndices-M)/G.Count) return false;
        N+=DrawVertices()*G.Count;
        M+=DrawIndices()*G.Count;
        return true;
    }
    // Match the WebGL order: blend shape, bind-space skin, instance, cell.
    // A double-sided sheet keeps one set of normals with opposite winding.
    template<class Put,class Triangle>
    bool Draw(const Group& G,Put&& Push,Triangle&& Face) const
    {
        U32 N=0,M=0;
        if (!Reserve(G,N,M)) return false;
        for (U32 I=0;I<G.Count;++I)
        {
            const Pose A=G.At(I);
            const auto Normal=A.Model.Normals();
            const U32 Start=I*DrawVertices();
            auto Evaluate=[&](U32 K,Vertex& Out)
            {
                const Byte* Row=Points+Stride*K;
                Basis V=Read<Basis>(Row);
                Row+=sizeof(Basis);
                const Byte* D=Row+(Bones ? sizeof(Skin) : 0);
                for (U32 J=0;J<Targets;++J)
                {
                    const float Weight=G.Weight(J);
                    if (Weight==0.f) continue;
                    const Change Delta=Read<Change>(D+J*sizeof(Change));
                    V.At=Add(V.At,Scale(Delta.At,Weight));
                    V.Normal=Add(V.Normal,Scale(Delta.Normal,Weight));
                }
                if (Bones)
                {
                    const Skin S=Read<Skin>(Row);
                    P At{},Direction{};
                    for (U32 J=0;J<4;++J)
                    {
                        const float Weight=S.Weight[J];
                        if (!Weight) continue;
                        const Affine B=G.Joint(S.Joint[J]);
                        At=Add(At,Scale(B.Point(V.At),Weight));
                        Direction=Add(Direction,Scale(B.Vector(V.Normal),Weight));
                    }
                    V.At=At;V.Normal=Direction;
                }
                const P L=A.Model.Point(V.At);
                if (!Range(L,-4096,4096)) return false;
                const P R=Normal.Vector(V.Normal),UnitNormal=Unit({-R.Z,R.X,R.Y});
                Out=Vertex{{-100.f*L.Z,100.f*L.X,100.f*L.Y},{UnitNormal.X,UnitNormal.Y,UnitNormal.Z},{},{},
                    {V.Colour.X*A.Tint.X,V.Colour.Y*A.Tint.Y,V.Colour.Z*A.Tint.Z,1}};
                return true;
            };
            if (!Flat) for (U32 J=0;J<Vertices;++J)
            {
                Vertex V;
                if (!Evaluate(J,V)) return false;
                Push(Start+J,V);
            }
            for (U32 J=0;J<Indices;J+=3)
            {
                const U32 X=Index(J),Y=Index(J+1),Z=Index(J+2);
                if (Flat)
                {
                    Vertex U,V,W;
                    if (!Evaluate(X,U) || !Evaluate(Y,V) || !Evaluate(Z,W)) return false;
                    auto Edge=[](const Vertex& First,const Vertex& Last)->P {
                        return {Last.P[0]-First.P[0],Last.P[1]-First.P[1],Last.P[2]-First.P[2]};
                    };
                    const auto R=Unit(Cross(Edge(U,W),Edge(U,V)));
                    for (auto* K : {&U,&V,&W}) { K->N[0]=R.X;K->N[1]=R.Y;K->N[2]=R.Z; }
                    Push(Start+J,U);
                    Push(Start+J+1,V);
                    Push(Start+J+2,W);
                }
                const U32 A0=Start+(Flat?J:X),A1=Start+(Flat?J+1:Y),A2=Start+(Flat?J+2:Z);
                Face(A0,A1,A2);
                if (Double) Face(A0,A2,A1);
            }
        }
        return true;
    }
};
}
