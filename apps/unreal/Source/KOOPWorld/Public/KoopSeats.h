#pragma once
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
    Point Previous{};
    bool bUpdated=false;
    static U32 Word(const Byte* P) { return U32(P[0])+(U32(P[1])<<8); }
    static U32 Size32(const Byte* P) { return Word(P)+(Word(P+2)<<16); }
    static int Coord(const Byte* P) { return int(Word(P)^32768u)-32768; }

    Point Position(U32 Id,U32 Block) const
    {
        const auto* P=Records+Id*16u;
        const auto A=Cells[Block].Origin;
        return {A.X+Word(P)/4096.f,A.Y+Word(P+2)/4096.f,A.Z+Word(P+4)/4096.f};
    }
    Seat Read(const Candidate& Choice) const
    {
        const auto* P=Records+Choice.Id*16u;
        return {Position(Choice.Id,Choice.Block),Coord(P+6)*(360.f/65536.f),
                Word(P+8)/32768.f,Word(P+10)/32768.f,Word(P+12)/32768.f,Word(P+14)};
    }
    static float Gap(float D) { return std::max(0.f,std::max(-D,D-16.f)); }

public:
    U32 Count() const { return U32(Wanted.size()); }
    U32 Visible() const { return U32(Slots.size()); }

    // The static mesh holds Bytes for the lifetime of the component.
    // Reject broken or incomplete attachments before drawing any part.
    bool Open(const Byte* Bytes,std::size_t Length)
    {
        *this=Stand{};
        if (!Bytes || Length<16 || std::memcmp(Bytes,"KST1",4) || Size32(Bytes+12)!=16) return false;
        const U32 Total=Size32(Bytes+4), Blocks=Size32(Bytes+8);
        if (!Total || Total>131072 || !Blocks || Blocks>4096 ||
            Length!=16u+8u*Blocks+16u*Total) return false;
        U32 Start=0;
        const Byte* P=Bytes+16;
        for (U32 I=0;I<Blocks;++I,P+=8)
        {
            const int X=Coord(P), Y=Coord(P+2), Z=Coord(P+4);
            const U32 N=Word(P+6);
            if (!N || N>Limit || Start+N>Total || X< -16 || X>=16 ||
                Y< -16 || Y>=16 || Z< -16 || Z>=16) return false;
            Cells.push_back({{X*16.f,Y*16.f,Z*16.f},Start,Start+N});
            Start+=N;
        }
        if (Start!=Total) return false;
        for (U32 I=0;I<Total;++I) if (Word(P+16*I+14)>=64) return false;
        Records=P;
        Wanted.resize(Total);
        return true;
    }

    // Keep the ISM dense, retaining the slot for each chair that still
    // fits. Only enter, exit and tail compaction require GPU changes.
    // A 3 m margin over the draw distance covers camera motion between visits.
    template<class Write>
    void Visit(Point Eye,Write Change)
    {
        if (!Records || !std::isfinite(Eye.X) || !std::isfinite(Eye.Y) || !std::isfinite(Eye.Z) ||
            (bUpdated && Previous.Distance2(Eye)<Step*Step)) return;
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
