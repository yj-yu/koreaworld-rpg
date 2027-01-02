#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

// The placement already includes the arm offset and the LED height. Keep
// the luminous aperture at that point even on bridges and sloped streets.
namespace KoopStreet
{
enum class Fitting { Mast, Utility, Campus, Canopy, Park, Yard, YardCap, Shore, Promenade,
                     Lane, Plaza, Footpath, Village, Garden, PathMarker, VillaEntry };
constexpr bool IsEntry(Fitting Type)
{
    return Type==Fitting::PathMarker || Type==Fitting::VillaEntry;
}
constexpr bool IsSite(Fitting Type)
{
    return Type==Fitting::Park || Type==Fitting::Yard || Type==Fitting::YardCap ||
        Type==Fitting::Shore || Type==Fitting::Promenade || Type==Fitting::Lane ||
        Type==Fitting::Plaza || Type==Fitting::Footpath || Type==Fitting::Village || Type==Fitting::Garden ||
        IsEntry(Type);
}
struct Optics
{
    float Candela, Radius, Inner, Outer, Aperture, Radiance, Green, Blue;
};

// Visual estimates for the source fixtures, not measured photometry.
// A canopy has two independently mounted strips with gain supplied by STR1.
// The campus arms share a central pool and receive their single gain once.
constexpr Optics Beam(Fitting Type)
{
    switch (Type)
    {
        case Fitting::Utility: return {190.f,1500.f,23.f,57.f,10.f,4.5f,.67f,.39f};
        case Fitting::Canopy: return {360.f,620.f,35.f,63.f,8.f,3.8f,.90f,.78f};
        case Fitting::Campus: return {940.f,2600.f,38.f,66.f,12.f,7.f,.86f,.69f};
        // The 6 and 9 m pools in small-parks.js and block-yards.js use the
        // streetlight material. Estimate about 1.6 lux under a full pool.
        case Fitting::Park: return {28.f,760.f,10.f,63.f,9.f,8.f,.84f,.66f};
        case Fitting::Yard: return {72.f,1200.f,10.f,63.f,10.f,9.f,.82f,.64f};
        case Fitting::YardCap: return {66.f,1150.f,10.f,63.f,10.f,9.f,.82f,.64f};
        // White promenade lamps and the smaller seawall pool. Navigational
        // lights have independent colours and periods in KoopSeaLights.
        case Fitting::Shore: return {68.f,660.f,6.f,39.f,9.f,9.f,.82f,.64f};
        case Fitting::Promenade: return {34.f,830.f,10.f,65.f,9.f,9.f,.82f,.64f};
        // Keep the lower lane heads close to their 4.5 m radius. The
        // village and garden use a brighter centre in open-lamps.js.
        // Use one cone for the two concentric source pools.
        case Fitting::Lane: return {32.f,665.f,10.f,56.f,8.f,9.f,.82f,.64f};
        case Fitting::Plaza: return {70.f,1180.f,10.f,63.f,10.f,9.f,.82f,.64f};
        case Fitting::Footpath: return {27.f,825.f,10.f,65.f,9.f,9.f,.82f,.64f};
        case Fitting::Village: return {20.f,810.f,19.f,65.f,9.f,9.f,.82f,.64f};
        case Fitting::Garden: return {39.f,950.f,19.f,65.f,9.f,9.f,.82f,.64f};
        // A hooded marker illuminates the path on one side only. Keep
        // the entrance cone within the width of the original stair bay.
        case Fitting::PathMarker: return {5.f,163.f,17.f,37.f,.9f,1.f,.65f,.29f};
        case Fitting::VillaEntry: return {98.f,304.f,14.f,25.f,3.f,1.f,.78f,.45f};
        default: return {940.f,2600.f,33.f,66.f,12.f,9.f,.86f,.69f};
    }
}
constexpr float Tilt(Fitting Type)
{
    // From vertical, outwards. Even the back edge points away from the
    // wall, with a small margin for the finite size of the aperture.
    return Type==Fitting::PathMarker ? 39.f : Type==Fitting::VillaEntry ? 27.f : 0.f;
}
inline Optics Beam(Fitting Type,float Spread)
{
    Optics Result=Beam(Type);
    if (IsSite(Type))
    {
        Result.Outer*=std::clamp(Spread,.10f,1.f);
        Result.Inner*=std::clamp((Spread-.8f)*5.f,0.f,1.f);
    }
    return Result;
}

struct Emitter
{
    double North,East,Up;
    Fitting Type;
    float Gain,Spread=1.f,Yaw=0.f;
};

// Keep surviving lights on the same components. Reassigning by array order
// would invalidate every following shadow when a single lamp left a tile.
// Only the key is rounded. Rendering always uses the precise source point.
class StreetLights
{
    using Key=std::array<std::int32_t,4>;
    struct Row
    {
        Key Id;
        Emitter Source;
        double Distance2;
        int Slot=-1;
        bool Shadows=false,Refresh=false,AllowShadow=true;
    };
    std::vector<Row> Previous,Current,Sites,Entries;
    std::vector<unsigned char> Used;
    int TileEast=0,TileSouth=0;
    double Radius=0;
    static bool ByKey(const Row& A,const Row& B)
    {
        return A.Id!=B.Id ? A.Id<B.Id : A.Source.Spread<B.Source.Spread;
    }
    static bool Closer(const Row& A,const Row& B)
    {
        return A.Distance2!=B.Distance2 ? A.Distance2<B.Distance2 : A.Id<B.Id;
    }
    static void Unique(std::vector<Row>& Rows)
    {
        std::sort(Rows.begin(),Rows.end(),ByKey);
        Rows.erase(std::unique(Rows.begin(),Rows.end(),[](const Row& A,const Row& B)
        {
            return A.Id==B.Id;
        }),Rows.end());
    }
    // A close pair in overlapping chunks should not double the light on
    // the same paving. Preserve all road lamps and ignore other levels.
    static float Overlap(const Row& A,const std::vector<Row>& Rows,bool OtherSites)
    {
        constexpr double Reach=500.;
        const auto& P=A.Source;
        float Sum=0;
        auto It=std::lower_bound(Rows.begin(),Rows.end(),A.Id[0]-Reach-1.,
            [](const Row& Item,double X){return Item.Id[0]<X;});
        for (;It!=Rows.end() && It->Id[0]<=A.Id[0]+Reach+1.;++It)
        {
            if (&A==&*It) continue;
            const auto& Q=It->Source;
            const double X=Q.North-P.North,Y=Q.East-P.East,D2=X*X+Y*Y;
            if (std::abs(Q.Up-P.Up)>500. || D2>=Reach*Reach) continue;
            const float T=float(1.-D2/(Reach*Reach));
            if (OtherSites) Sum+=T*T;
            else Sum=std::max(Sum,T*T);
        }
        return Sum;
    }
public:
    // Well above a normal street view. Bound exceptional dense junctions
    // or a manually extended radius without a bright edge at the cutoff.
    static constexpr int Limit=512,SiteLimit=36,SiteShadows=4;
    static constexpr double EntryRange=2200.;
    void Begin(int East,int South,double Range)
    {
        Current.clear();
        Sites.clear();
        Entries.clear();
        TileEast=East;
        TileSouth=South;
        Radius=Range>0 && std::isfinite(Range) ? Range : 0.;
    }
    void Offer(const Emitter& Head,double D2)
    {
        if (!(D2>=0 && D2<Radius*Radius)) return;
        if (IsEntry(Head.Type) && (!(D2<EntryRange*EntryRange) || !std::isfinite(Head.Yaw) ||
            !(Head.Gain>0 && Head.Gain<=1) || Head.Spread!=1.f)) return;
        const auto Cm=[](double Value){return static_cast<std::int32_t>(std::round(Value));};
        const Key Id={Cm(Head.North-100000.*TileSouth),Cm(Head.East+100000.*TileEast),
                      Cm(Head.Up),static_cast<std::int32_t>(Head.Type)};
        auto& Rows=IsEntry(Head.Type) ? Entries : IsSite(Head.Type) ? Sites : Current;
        Rows.push_back({Id,Head,D2});
    }
    template<class Show,class Hide>
    void Present(bool Cinematic,float Night,Show Draw,Hide Retire)
    {
        if (!(Night>0)) { Current.clear(); Sites.clear(); }
        Unique(Current);
        if (Current.size()>Limit)
        {
            const auto Cut=Current.begin()+Limit;
            std::nth_element(Current.begin(),Cut,Current.end(),Closer);
            Radius=std::sqrt(Cut->Distance2);
            Current.resize(Limit);
            std::sort(Current.begin(),Current.end(),ByKey);
        }
        // Only shadowed entrance fittings can contribute. Cull surplus
        // candidates before they could displace or dim existing park lights.
        double EntryRadius=EntryRange;
        if (Night>0 && Cinematic && !Entries.empty() && Current.size()<Limit)
        {
            Unique(Entries);
            if (Entries.size()>SiteShadows)
            {
                const auto Cut=Entries.begin()+SiteShadows;
                std::nth_element(Entries.begin(),Cut,Entries.end(),Closer);
                EntryRadius=std::sqrt(Cut->Distance2);
                Entries.resize(SiteShadows);
            }
            Sites.insert(Sites.end(),Entries.begin(),Entries.end());
        }
        // Reserve the entire previous road budget. Only the site fade can
        // move as a dense square fills the remaining slots.
        double SiteRadius=Radius;
        if (!Sites.empty() && Current.size()<Limit)
        {
            const auto Spare=std::min<std::size_t>(SiteLimit,Limit-Current.size());
            Unique(Sites);
            if (Sites.size()>Spare)
            {
                const auto Cut=Sites.begin()+Spare;
                std::nth_element(Sites.begin(),Cut,Sites.end(),Closer);
                SiteRadius=std::sqrt(Cut->Distance2);
                Sites.resize(Spare);
                std::sort(Sites.begin(),Sites.end(),ByKey);
            }
            for (auto& Site:Sites)
                Site.Source.Gain*=(1.f-Overlap(Site,Current,false))/(1.f+Overlap(Site,Sites,true));
            std::sort(Sites.begin(),Sites.end(),Closer);
            int Shadows=0;
            for (auto& Site:Sites)
            {
                if (Site.Source.Gain<=.001f) continue;
                // The upright cap sits on a post. A central shadow map
                // would be inside the pole and black out its own light.
                Site.AllowShadow=Site.Source.Type!=Fitting::YardCap && Shadows++<SiteShadows;
                // A neighbouring wall, fence or stair must occlude the cone.
                // Keep the emissive surface alone when no shadow is available.
                if (IsEntry(Site.Source.Type) && (!Cinematic || !Site.AllowShadow)) continue;
                Current.push_back(Site);
            }
            std::sort(Current.begin(),Current.end(),ByKey);
        }
        // Reserve all the continuing lights before a newcomer takes a slot.
        Used.assign(std::max(Used.size(),Current.size()),0);
        auto Old=Previous.begin();
        for (auto& Lamp:Current)
        {
            while (Old!=Previous.end() && Old->Id<Lamp.Id) ++Old;
            if (Old!=Previous.end() && Old->Id==Lamp.Id)
            {
                Lamp.Slot=Old->Slot;
                Lamp.Shadows=Old->Shadows;
                Lamp.Refresh=Lamp.Source.Spread!=Old->Source.Spread || Lamp.Source.Yaw!=Old->Source.Yaw;
                Used[Lamp.Slot]=1;
            }
        }
        int Next=0;
        for (auto& Lamp:Current)
        {
            const bool Fresh=Lamp.Slot<0;
            if (Fresh)
            {
                while (Used[Next]) ++Next;
                Lamp.Slot=Next;
                Used[Next]=1;
            }
            // T-shaped lamps have no central lens. The pooled source is
            // inside the mast, where a shadow map would block both arms.
            const bool Site=IsSite(Lamp.Source.Type);
            const double ShadowRange=Site ? (Lamp.Shadows ? 2800. : 2400.) : (Lamp.Shadows ? 4500. : 4000.);
            Lamp.Shadows=Cinematic && Lamp.AllowShadow && Lamp.Source.Type!=Fitting::Campus &&
                Lamp.Distance2<ShadowRange*ShadowRange;
            const double D=std::sqrt(Lamp.Distance2);
            const double Range=IsEntry(Lamp.Source.Type) ? std::min(SiteRadius,EntryRadius) : Site ? SiteRadius : Radius;
            const double T=Range>0 ? std::clamp((1.-D/Range)/.28,0.,1.) : 0.;
            const float Strength=Lamp.Source.Gain*(Site?Night*Night:Night)*float(T*T*(3.-2.*T));
            Draw(Lamp.Slot,Lamp.Source,Strength,Lamp.Shadows,Fresh || Lamp.Refresh);
        }
        for (const auto& Lamp:Previous) if (!Used[Lamp.Slot]) Retire(Lamp.Slot);
        Previous.swap(Current);
    }
};
}
