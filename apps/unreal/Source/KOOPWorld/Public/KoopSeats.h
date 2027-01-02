#pragma once
#include "KoopMesh.h"
#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <cmath>
#include <cstring>
#include <vector>

// View of an immutable, cooked chair attachment. Local coordinates use
// Unreal axes in metres. Neither the grid nor the shells own collision.
namespace KoopSeats
{
using U32=std::uint32_t;
using Byte=std::uint8_t;
inline constexpr U32 Limit=4096;
inline constexpr U32 Upload=1024;
inline constexpr float Enter=315.f, Leave=360.f;
inline constexpr float Reach=23.f, Step=2.f;

struct Point
{
    float X,Y,Z;
    float Distance2(Point P) const
    {
        const float A=X-P.X, B=Y-P.Y, C=Z-P.Z;
        return A*A+B*B+C*C;
    }
};
struct Seat
{
    Point Location;
    float Yaw, Red, Green, Blue;
    U32 Label;
    float Width;
};

class Stand
{
    struct Cell { Point Origin; U32 Begin,End; };
    struct Candidate { U32 Id,Block; float D2; };
    std::vector<Cell> Cells;
    std::vector<Byte> Wanted;
    std::vector<Candidate> Next;
    std::vector<U32> Slots;
    const Byte* Records=nullptr;
    KoopGeometry::View Lods[2];
    U32 Stride=16, Total=0, Written=0, BlockIndex=0, Offset=0;
    Point Previous{};
    bool bUpdated=false;
    static U32 Word(const Byte* P) { return U32(P[0])+(U32(P[1])<<8); }
    static U32 Size32(const Byte* P) { return Word(P)+(Word(P+2)<<16); }
    static int Coord(const Byte* P) { return int(Word(P)^32768u)-32768; }

    Point Position(U32 Id,U32 Block) const
    {
        const auto* P=Records+Id*Stride;
        const auto A=Cells[Block].Origin;
        return {A.X+Word(P)/4096.f,A.Y+Word(P+2)/4096.f,A.Z+Word(P+4)/4096.f};
    }
    Seat Read(const Candidate& Choice) const
    {
        const auto* P=Records+Choice.Id*Stride;
        return {Position(Choice.Id,Choice.Block),Coord(P+6)*(360.f/65536.f),
                Word(P+8)/32768.f,Word(P+10)/32768.f,Word(P+12)/32768.f,Word(P+14),
                HasLods() ? Word(P+16)/32768.f : 1.f};
    }
    static float Gap(float D) { return std::max(0.f,std::max(-D,D-16.f)); }

public:
    U32 Count() const { return Total; }
    bool HasLods() const { return Stride==18; }
    const KoopGeometry::View& Lod(U32 Level) const { return Lods[Level]; }
    U32 Visible() const { return HasLods() ? Written : U32(Slots.size()); }

    // The static mesh holds Bytes for the lifetime of the component.
    // Reject broken or incomplete attachments before drawing any part.
    bool Open(const Byte* Bytes,std::size_t Length)
    {
        *this=Stand{};
        if (!Bytes || Length<16) return false;
        if (!std::memcmp(Bytes,"KST2",4)) Stride=18;
        else if (std::memcmp(Bytes,"KST1",4)) return false;
        const U32 NSeats=Size32(Bytes+4), Blocks=Size32(Bytes+8);
        if (Size32(Bytes+12)!=Stride || !NSeats || NSeats>131072 || !Blocks || Blocks>4096) return false;
        std::size_t At=16u+8u*Blocks+Stride*NSeats;
        if (At>Length) return false;
        if (HasLods()) for (auto& Level:Lods)
        {
            if (Length-At<4) return false;
            const U32 N=Size32(Bytes+At);
            At+=4;
            if (N>65536 || N>Length-At || !Level.Open(Bytes+At,N)) return false;
            At+=N;
        }
        if (At!=Length || (HasLods() && Lods[0].Indices<=Lods[1].Indices)) return false;
        U32 Start=0;
        const Byte* P=Bytes+16;
        for (U32 I=0;I<Blocks;++I,P+=8)
        {
            const int X=Coord(P), Y=Coord(P+2), Z=Coord(P+4);
            const U32 N=Word(P+6);
            if (!N || N>Limit || Start+N>NSeats || X< -16 || X>=16 ||
                Y< -16 || Y>=16 || Z< -16 || Z>=16) return false;
            Cells.push_back({{X*16.f,Y*16.f,Z*16.f},Start,Start+N});
            Start+=N;
        }
        if (Start!=NSeats) return false;
        for (U32 I=0;I<NSeats;++I)
        {
            const auto* Row=P+Stride*I;
            if (Word(Row+14)>=64 || (HasLods() && (Word(Row+16)<16384 || Word(Row+16)>49152))) return false;
        }
        Records=P;
        Total=NSeats;
        if (!HasLods()) Wanted.resize(Total);
        return true;
    }

    // Keep the ISM dense, retaining the slot for each chair that still
    // fits. Only enter, exit and tail compaction require GPU changes.
    // A 3 m margin over the draw distance covers camera motion between visits.
    template<class Write>
    void Visit(Point Eye,Write Change)
    {
        if (!Records || !std::isfinite(Eye.X) || !std::isfinite(Eye.Y) || !std::isfinite(Eye.Z) ||
            (!HasLods() && bUpdated && Previous.Distance2(Eye)<Step*Step)) return;
        if (HasLods())
        {
            // The source has three exclusive moulds. Append near blocks
            // first in bounded slices, then let the GPU choose one LOD
            // per instance. No further CPU uploads until a real departure.
            const float D2=Eye.Distance2({});
            if (D2>Leave*Leave)
            {
                Written=BlockIndex=Offset=0;
                return;
            }
            if (Written==Total || (!Written && D2>=Enter*Enter)) return;
            if (!Written)
            {
                const Point Target{Eye.X-8.f,Eye.Y-8.f,Eye.Z-8.f};
                std::sort(Cells.begin(),Cells.end(),[Target](const Cell& A,const Cell& B)
                {
                    const float X=A.Origin.Distance2(Target), Y=B.Origin.Distance2(Target);
                    return X==Y ? A.Begin<B.Begin : X<Y;
                });
            }
            const U32 Until=std::min(Total,Written+Upload);
            while (Written<Until)
            {
                const auto& Block=Cells[BlockIndex];
                const U32 Id=Block.Begin+Offset++;
                Change(Written++,Read({Id,BlockIndex,0.f}));
                if (Id+1==Block.End) { ++BlockIndex; Offset=0; }
            }
            return;
        }
        bUpdated=true;
        Previous=Eye;
        Next.clear();
        for (U32 I=0;I<Cells.size();++I)
        {
            const auto& CellData=Cells[I];
            const auto A=CellData.Origin;
            const float X=Gap(Eye.X-A.X), Y=Gap(Eye.Y-A.Y), Z=Gap(Eye.Z-A.Z);
            if (X*X+Y*Y+Z*Z>Reach*Reach) continue;
            for (U32 J=CellData.Begin;J<CellData.End;++J)
            {
                const float D2=Position(J,I).Distance2(Eye);
                if (D2<=Reach*Reach) Next.push_back({J,I,D2});
            }
        }
        if (Next.size()>Limit)
        {
            std::nth_element(Next.begin(),Next.begin()+Limit,Next.end(),[](const Candidate& A,const Candidate& B)
            { return A.D2==B.D2 ? A.Id<B.Id : A.D2<B.D2; });
            Next.resize(Limit);
        }
        for (const auto& Item:Next) Wanted[Item.Id]=1;
        const U32 Common=std::min(Visible(),U32(Next.size()));
        for (U32 I=0;I<Common;++I) if (Wanted[Slots[I]]) Wanted[Slots[I]]=2;
        Slots.resize(Next.size());
        U32 Cursor=0;
        for (U32 I=0;I<Slots.size();++I)
        {
            if (I<Common && Wanted[Slots[I]]==2) continue;
            while (Wanted[Next[Cursor].Id]==2) ++Cursor;
            const auto& Item=Next[Cursor++];
            Slots[I]=Item.Id;
            Change(I,Read(Item));
        }
        for (const auto& Item:Next) Wanted[Item.Id]=0;
    }
};
}
