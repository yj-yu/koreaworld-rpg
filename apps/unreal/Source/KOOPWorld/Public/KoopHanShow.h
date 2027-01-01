#pragma once

#include <cmath>
#include <cstdint>
#include <cstring>

// Source axes are east, up, south in metres. A strip belongs to its
// midpoint tile. A complete pair of fountain curtains has a single owner.
// Never feed these collapsed faces to simplification or collision.
namespace KoopHanShow
{
using Byte = std::uint8_t;
using Index = std::uint32_t;
constexpr Index LineBytes=44, ColumnBytes=20;
constexpr Index BatchLimit=256, TileLimit=2048, LineLimit=8192;
constexpr Index NozzleLimit=512, StepLimit=48;
constexpr Index MaxOwner=1024;

struct Point
{
    float X,Y,Z;
    bool Valid() const
    {
        return std::abs(X)<1.e6f && std::abs(Z)<1.e6f && Y>=-10.f && Y<=500.f;
    }
};

struct Line
{
    Point A,B,Axis;
    float Width;
    Byte R,G,Blue,Pad;
    bool Valid(int X,int Z) const
    {
        if (!A.Valid() || !B.Valid() || !(Width>0.f && Width<=2.f) || Pad ||
            std::floor((double(A.X)+B.X)/2000.)!=X ||
            std::floor((double(A.Z)+B.Z)/2000.)!=Z) return false;
        const float D=Axis.X*Axis.X+Axis.Y*Axis.Y+Axis.Z*Axis.Z;
        return D>=.0001f && D<=1000000.f &&
               std::abs(B.X-A.X-Axis.X)<=.008f && std::abs(B.Y-A.Y-Axis.Y)<=.008f &&
               std::abs(B.Z-A.Z-Axis.Z)<=.008f;
    }
};

struct Column
{
    Point A;
    float DX,DZ;
    bool Valid(int X,int Z) const
    {
        return A.Valid() && std::abs(DX*DX+DZ*DZ-1.f)<.001f &&
               std::floor(double(A.X)/1000.)==X && std::floor(double(A.Z)/1000.)==Z;
    }
};

static_assert(sizeof(Line)==LineBytes && sizeof(Column)==ColumnBytes);
static_assert(sizeof(float)==4);

// Packed renderer data uses the same little-endian layout as KWM1.
// Copying also permits unaligned storage and keeps the reader testable.
struct View
{
    const Byte* Rows=nullptr;
    Index Count=0,Nozzles=0,Intervals=0;
    template<class T> T At(Index I) const
    {
        T Row;
        std::memcpy(&Row,Rows+I*sizeof(T),sizeof(T));
        return Row;
    }
    bool Open(const Byte* Bytes,Index Size,int X,int Z,Index N=0,Index M=0)
    {
        *this={};
        if (!Bytes || !Size || X<-int(MaxOwner) || X>int(MaxOwner) ||
            Z<-int(MaxOwner) || Z>int(MaxOwner)) return false;
        if (N || M)
        {
            if (!N || N>NozzleLimit || M<2 || M>StepLimit || Size!=ColumnBytes*2*(N+1)) return false;
        }
        else if (Size%LineBytes || Size>LineBytes*TileLimit) return false;
        View Test{Bytes,Size/(N ? ColumnBytes : LineBytes),N,M};
        for (Index I=0;I<Test.Count;++I)
        {
            if (N ? !Test.At<Column>(I).Valid(X,Z) : !Test.At<Line>(I).Valid(X,Z)) return false;
        }
        *this=Test;
        return true;
    }

    // Keep every authored time step and refine only along a jet. The
    // interval count belongs to the source. No topology crosses the median.
    Index Steps() const { return Intervals*3; }
    Index Vertices() const { return Nozzles ? Count*(Steps()+1) : Count*4; }
    Index Indices() const { return Nozzles ? 12*Nozzles*Steps() : Count*6; }
    template<class Write> void Triangles(Write Emit) const
    {
        if (!Nozzles)
        {
            for (Index I=0; I<Count*4; I+=4)
            {
                Emit(I,I+1,I+2);
                Emit(I,I+2,I+3);
            }
            return;
        }
        const Index M=Steps();
        for (Index I=0; I<Count; ++I)
        {
            if (I%(Nozzles+1)==Nozzles) continue;
            for (Index J=0; J<M; ++J)
            {
                const Index V=I*(M+1)+J;
                Emit(V,V+M+1,V+1);
                Emit(V+1,V+M+1,V+M+2);
            }
        }
    }
};
}
