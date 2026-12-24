#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <vector>
#include <set>
using namespace KoopTransport;
using Bytes=std::vector<Byte>;
static Bytes Read(const std::string& Path)
{
    std::ifstream File(Path,std::ios::binary);
    assert(File);
    return Bytes(std::istreambuf_iterator<char>(File),{});
}
static void Put(Bytes& Data,std::size_t At,U32 Value)
{
    assert(Data.size()>=4 && At<=Data.size()-4);
    std::memcpy(Data.data()+At,&Value,4);
}
int main(int Argc,char** Argv)
{
    assert(Argc==2);
    const std::string Dir=std::string(Argv[1])+"/";
    assert(KoopLayers::Supported(false)&32);
    auto Data=Read(Dir+"riding.kwf");
    KoopLayers::Frame State;
    assert(State.Open(Data.data(),Data.size()));
    const auto& Fleet=State.Transport;
    assert(Fleet.Count>8 && Fleet.At(Fleet.Count).Shape==0);
    Continuity Panel;
    auto Request=Fleet.At(0);
    U32 Used=0;
    assert(!Panel.Select(Request,false,false,false));
    assert(!Panel.Retain(false,Used));
    for (int Frame=0;Frame<300;++Frame)
    {
        ++Request.Shape;
        assert(Panel.Select(Request,false,false,true)==Request.Shape-1);
        Panel.Bytes=65536;
        assert(Panel.Retain(false,Used));
    }
    assert(Used==300*65536);
    assert(Panel.Select(Request,true,false,true)==Request.Shape);
    assert(!Panel.Waiting);
    assert(!Panel.Select(Request,false,true,true) && !Panel.Retain(true,Used));
    Used=96u*1024*1024;
    assert(!Panel.Retain(false,Used));
    ++Request.Kind;
    assert(!Panel.Select(Request,false,false,true) && !Panel.Bytes);
    const std::size_t Offset=Fleet.Source-Data.data();
    std::set<U32> Shapes;
    U32 Vehicles=0,Wheels=0,Total=0;
    for (U32 I=0;I<Fleet.Count;++I)
    {
        const auto R=Fleet.At(I);
        assert(R.Valid());
        if (R.Kind==1) ++Vehicles;
        if (R.Kind==3) ++Wheels;
        if (!Shapes.insert(R.Shape).second) continue;
        const auto File=Read(Dir+"Transport_"+std::to_string(R.Shape)+".kwm");
        KoopGeometry::View V;
        assert(OpenShape(V,File.data(),File.size()));
        Total+=V.Vertices;
        assert(!OpenShape(V,File.data(),File.size()-1) && !V.Vertices);
        for (const int K:{16,28,40,48,56})
        {
            auto Bad=File;
            const float Invalid=999999.f;
            std::memcpy(Bad.data()+K,&Invalid,4);
            assert(!OpenShape(V,Bad.data(),Bad.size()));
        }
    }
    assert(Vehicles>=2 && Wheels>=10 && Total>5000);
    U32 Rejected=0;
    for (U32 K=0;K<16;++K)
    {
        auto Bad=Data;
        U32 Invalid=0x7fc00000u;
        if (!K || K==1 || K==15) Invalid=0;
        assert(Offset<=Bad.size() && Bad.size()-Offset>=sizeof(Item));
        Put(Bad,Offset+4*K,Invalid);
        assert(!State.Open(Bad.data(),Bad.size()) && !State.Transport.Count);
        ++Rejected;
    }
    auto Cloned=Data;
    assert(Offset<=Cloned.size() && Cloned.size()-Offset>=2*sizeof(Item));
    std::memcpy(Cloned.data()+Offset+sizeof(Item),Cloned.data()+Offset,sizeof(Item));
    assert(!State.Open(Cloned.data(),Cloned.size()));
    assert(!State.Open(Data.data(),Data.size()-1));
    assert(!State.Transport.Open(nullptr,64));
    assert(!State.Transport.Open(Data.data(),Limit*64+64));
    const auto Base=Read(Dir+"shared.kwf");
    assert(State.Open(Base.data(),Base.size()) && !State.Transport.Count);
    const auto Room=Read(Dir+"inside.kwf");
    assert(!State.Open(Room.data(),Room.size()));
    for (const auto* File:{"painted.kwf","reverse.kwf"})
    {
        const auto Rich=Read(Dir+File);
        assert(State.Open(Rich.data(),Rich.size()) && State.Transport.Paints);
        U32 Painted=0,Car=0;
        for (U32 I=0;I<State.Transport.Count;++I)
        {
            const auto P=State.Transport.Colour(I);
            assert(P.Slot==State.Transport.At(I).Slot);
            if (P.Id==1) { ++Car; assert(P.Glow.X==0 && State.Transport.At(I).Kind==1); }
            else if (P.Id) { ++Painted; assert(P.Glow.X>0 && P.Glow.Z<P.Glow.X); }
        }
        assert(Painted>=10 && Car==Vehicles);
        Paint A{1,123,{.25f,.5f,.125f}},B=A;
        ++B.Slot;
        assert(A.SameLight(B));
        const Position Day=A.Illuminate({2,4,8},0);
        assert(Day.X==.5f && Day.Y==2 && Day.Z==1);
        B.Glow.Z=0;
        assert(!A.SameLight(B));
        B=A;
        ++B.Id;
        assert(!A.SameLight(B));
        Paint Rail{1,1,{0,0,0}};
        assert(Rail.Illuminate({1,2,3},1).X==0);
        Rail.Glow={1.8f,1.8f,1.8f};
        assert(Rail.Illuminate({1,2,3},0).Y==3.6f);
        assert(Paint{}.Illuminate({1,2,3},0).X==.12f);
        assert(Paint{}.Illuminate({1,2,3},1).X==1);
        const std::size_t First=State.Transport.Paints-Rich.data();
        for (U32 I=0;I<5;++I)
        {
            auto Bad=Rich;
            const U32 Invalid=0xffffffff;
            std::memcpy(Bad.data()+First+4*I,&Invalid,4);
            assert(!State.Open(Bad.data(),Bad.size()) && !State.Transport.Paints);
            ++Rejected;
        }
    }
    for (const auto* File:{"orphan.kwf","truncated.kwf"})
    {
        const auto Invalid=Read(Dir+File);
        assert(!State.Open(Invalid.data(),Invalid.size()) && !State.Transport.Paints);
        ++Rejected;
    }
    std::cout<<"[PASS] MOV1 "<<Shapes.size()<<" shapes, "<<Total<<" vertices, "
        <<Vehicles<<" railcars, "<<Wheels<<" trolley components, "<<Rejected+5<<" rejected samples\n";
}
