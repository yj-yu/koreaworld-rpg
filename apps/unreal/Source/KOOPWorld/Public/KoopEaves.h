#pragma once

#include <cmath>
#include <cstdint>
#include <cstring>
#include <algorithm>
#include <vector>

// Dimensions are in the KWM's local centimetres. Infer the rows from the
// two UV rails already painted by gen_palaces.uvr or bukchon/kit.at. Do
// not distribute caps over roofs, change the footprint or move an entrance.
namespace KoopEaves
{
enum class Layout : std::uint8_t { None, Palace, Royal, Hanok, TallHanok };

struct Point
{
    float X,Y,Z;
    Point operator-(Point B) const {return {X-B.X,Y-B.Y,Z-B.Z};}
    Point operator+(Point B) const {return {X+B.X,Y+B.Y,Z+B.Z};}
    Point operator*(float T) const {return {X*T,Y*T,Z*T};}
    float Dot(Point B) const {return X*B.X+Y*B.Y+Z*B.Z;}
    float Square() const {return Dot(*this);}
    bool Local() const {return Square()<1.e12f;}
};

struct Row
{
    Point Start, Step;
    float Width, Height;
    std::uint32_t Count;

    Point At(std::uint32_t I) const {return Start+Step*float(I);}
    bool Valid() const
    {
        const float Span=Step.X*Step.X+Step.Y*Step.Y;
        return Count>0 && Count<=512 && Start.Local() && At(Count-1).Local() &&
            Span>=16*16 && Span<=39*39 && std::abs(Step.Z)<22 &&
            Width>=3 && Width<11 && Height>=1.5f && Height<14;
    }
};
static_assert(sizeof(Row)==36,"Unexpected eave row packing");

inline constexpr std::size_t MaxRows=16384;

// Resolve just the integer interval cut by the eye sphere on each rail.
// Never walk every printed repeat, even when crossing an entire palace.
class Window
{
    struct Candidate
    {
        std::uint32_t Key,Slot;
        float Score;
        bool operator<(const Candidate& B) const
        {
            return Score==B.Score ? Key<B.Key : Score<B.Score;
        }
    };

    std::vector<Row> Rows;
    std::vector<Candidate> Current,Work;
    std::vector<std::uint32_t> Slots,Next;
    Point Low{},High{},Last{};
    bool Started=false;

    void Nearest()
    {
        if (Work.size()<=Limit) return;
        std::nth_element(Work.begin(),Work.begin()+Limit,Work.end());
        Work.resize(Limit);
    }

public:
    static constexpr std::uint32_t Limit=1280, Empty=~std::uint32_t(0);
    static constexpr float Enter=1500,Leave=1750;
    std::size_t Visible() const {return Slots.size();}

    bool Open(const std::uint8_t* Data,std::size_t Size)
    {
        *this=Window{};
        if (!Data || !Size || Size%sizeof(Row) || Size>MaxRows*sizeof(Row)) return false;
        Rows.resize(Size/sizeof(Row));
        std::memcpy(Rows.data(),Data,Size);
        Low=High=Rows.front().Start;
        for (const auto& R:Rows)
        {
            if (!R.Valid()) {Rows.clear();return false;}
            for (Point P:{R.Start,R.At(R.Count-1)})
            {
                Low={std::min(Low.X,P.X),std::min(Low.Y,P.Y),std::min(Low.Z,P.Z)};
                High={std::max(High.X,P.X),std::max(High.Y,P.Y),std::max(High.Z,P.Z)};
            }
        }
        return true;
    }

    template<class Write>
    void Visit(Point Eye,Write&& Emit)
    {
        if (Rows.empty() || !Eye.Local() || (Started && (Last-Eye).Square()<35*35)) return;
        Started=true;
        Last=Eye;
        if (Current.empty() && (Eye.X<Low.X-Enter || Eye.Y<Low.Y-Enter || Eye.Z<Low.Z-Enter ||
            Eye.X>High.X+Enter || Eye.Y>High.Y+Enter || Eye.Z>High.Z+Enter)) return;

        Work.clear();
        auto Previous=Current.begin();
        for (std::uint32_t I=0;I<Rows.size();++I)
        {
            const Row& R=Rows[I];
            const Point Offset=Eye-R.Start;
            const float Inv=1.f/R.Step.Square(),T=Offset.Dot(R.Step)*Inv;
            const float LastIndex=float(R.Count-1);
            const auto Range=[&](float N){return std::clamp(N,0.f,LastIndex);};
            if ((Offset-R.Step*Range(T)).Square()>Leave*Leave) continue;
            const float R2=Leave*Leave-(Offset-R.Step*T).Square();
            if (R2<0) continue;
            const float Width=std::sqrt(R2*Inv);
            const auto End=std::uint32_t(Range(T+Width));
            for (auto J=std::uint32_t(std::ceil(Range(T-Width)));J<=End;++J)
            {
                const auto Key=I*512+J;
                while (Previous!=Current.end() && Previous->Key<Key) ++Previous;
                const float D2=(R.At(J)-Eye).Square();
                const bool Stayed=Previous!=Current.end() && Previous->Key==Key;
                if (D2>Leave*Leave || (!Stayed && D2>Enter*Enter)) continue;
                Work.push_back({Key,Stayed ? Previous->Slot : Empty,Stayed ? .9f*D2 : D2});
                if (Work.size()==3*Limit) Nearest();
            }
        }
        Nearest();
        std::sort(Work.begin(),Work.end(),[](const Candidate& A,const Candidate& B){return A.Key<B.Key;});

        // Preserve surviving instance indices. Compact only the trailing
        // slots when the window shrinks. A stationary camera writes nothing.
        Next.assign(Work.size(),Empty);
        for (const auto& C:Work) if (C.Slot<Next.size()) Next[C.Slot]=C.Key;
        std::uint32_t Hole=0;
        for (auto& C:Work)
        {
            if (C.Slot<Next.size()) continue;
            while (Next[Hole]!=Empty) ++Hole;
            Next[Hole]=C.Key;
            C.Slot=Hole;
        }
        for (std::uint32_t I=0;I<Next.size();++I)
        {
            if (I<Slots.size() && Next[I]==Slots[I]) continue;
            const Row& R=Rows[Next[I]/512];
            Emit(I,R,R.At(Next[I]%512));
        }
        Current.swap(Work);
        Slots.swap(Next);
    }
};
}
