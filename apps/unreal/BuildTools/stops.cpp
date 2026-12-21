// Read STR1 through the production KXL1 validator with no engine SDK.
#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <vector>

int main(int Argc,char** Argv)
{
    using namespace KoopStreet;
    assert(Argc>1 && (KoopLayers::Supported(false)&KoopLayers::StreetData));
    unsigned Entries=0,Lights=0,Bad=0;
    for (int J=1;J<Argc;++J)
    {
        std::ifstream Stream(Argv[J],std::ios::binary);
        assert(Stream);
        std::vector<Byte> Source(std::istreambuf_iterator<char>(Stream),{});
        Source.insert(Source.begin(),0); // unaligned input
        auto Open=[&](KoopLayers::Frame& Read)
        {
            return Read.Open(Source.data()+1,Source.size()-1);
        };
        KoopLayers::Frame Sample;
        assert(Open(Sample));
        const auto& Layout=Sample.Fixtures;
        assert(Layout.Count && Layout.Count<=224 && !Layout.At(Layout.Count).Kind);
        const auto Offset=std::size_t(Layout.Bytes-Source.data());
        assert(!Sample.Secondary.Items);
        if (J==2)
        {
            const auto& Labels=Sample.Labels;
            assert(Labels.Count==1 && Labels.At(0).Style==KoopScene::Plate);
            auto Raw=Source;
            std::memcpy(Raw.data()+Offset-8,"AUX1",4);
            KoopLayers::Frame Stale;
            assert(!Stale.Open(Raw.data()+1,Raw.size()-1));
            const auto Start=std::size_t(Labels.Items-Source.data());
            std::memset(Raw.data()+Start+12,0,4);
            std::memcpy(Raw.data()+Offset-8,"STR1",4);
            assert(!Stale.Open(Raw.data()+1,Raw.size()-1));
        }
        for (U32 I=0;I<Layout.Count;++I)
        {
            auto Row=Layout.At(I);
            const auto L=Row.Head(Layout.Kit,-1),R=Row.Head(Layout.Kit,1);
            const bool Canopy=Row.Kind==Shelter;
            assert(std::abs(std::hypot(L.North-R.North,L.East-R.East)-(Canopy?Layout.Kit.Offset*2:0))<.08f);
            assert(std::abs(L.Up-Row.Up-(Canopy?Layout.Kit.Height:Layout.Kit.Led))<.04f);
            assert(L.Strength==(Canopy?Layout.Kit.Strength:Row.Gain) && L.Strength==R.Strength);
            if (J==1 && I==0)
            {
                assert(Canopy && L.North==-300 && L.East==1600 && L.Up==590 && R.North==100);
            }
            ++Entries;
            Lights+=Canopy?2:1;
        }
        KoopLayers::Frame Broken;
        assert(!Broken.Open(Source.data()+1,Source.size()-2));
        for (unsigned Id=0;Id<11;++Id)
        {
            auto* At=Source.data()+Offset+Id*4;
            U32 Old;
            std::memcpy(&Old,At,4);
            std::memset(At,255,4);
            assert(!Open(Broken) && !Broken.Fixtures.Bytes);
            std::memcpy(At,&Old,4);
            ++Bad;
        }
        // An unknown block is skippable. A duplicate supported tag is not.
        if (J==1)
        {
            assert(Source.size()>17);
            U32 Count=2;
            const std::vector<Byte> Block(Source.begin()+Offset-8,Source.end());
            Source.insert(Source.end(),Block.begin(),Block.end());
            std::memcpy(Source.data()+9,&Count,4);
            assert(!Open(Broken));
            std::memcpy(Source.data()+Offset-8,"AUX1",4);
            assert(Open(Broken) && Broken.Fixtures.Count==Layout.Count);
        }
    }
    std::cout<<"STR1: "<<Entries<<" fixtures, "<<Lights<<" light anchors, "<<Bad<<" damaged fields rejected.\n";
}
