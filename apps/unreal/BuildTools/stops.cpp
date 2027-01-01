// Read STR1 through the production KXL1 validator with no engine SDK.
#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include "../Source/KOOPWorld/Public/KoopFrameReader.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <utility>
#include <vector>

// Use the actual emitted KXL1 and its embedded KWF4, including unaligned
// records, to exercise the short read and the existing full decoder.
static void CheckRead(const KoopLive::Byte* Data,std::size_t Size)
{
    using namespace KoopFrameReader;
    using KoopLive::Byte;
    using KoopLive::U32;
    KoopLayers::Frame Frame;
    assert(Frame.Open(Data,Size));
    const auto Id=Frame.Base.State.Session, Serial=Frame.Base.State.Serial;
    std::vector<Byte> Bytes;
    std::size_t Offset=0,Allocations=0;
    auto Poll=[&](U32 Session,U32 Last,std::int64_t Length,std::size_t Available)
    {
        Offset=Allocations=0;
        return Copy(Length,Session,Last,[&](Byte* Out,std::size_t N)
        {
            if (Offset+N>Available) return false;
            std::memcpy(Out,Data+Offset,N);
            Offset+=N;
            return true;
        },[&](std::size_t N)
        {
            ++Allocations;
            Bytes.resize(N);
            return Bytes.data();
        });
    };
    assert(Poll(Id,Serial,Size,Prefix)==Result::Repeated && !Allocations && Offset==Prefix);
    assert(Poll(Id,~U32(0),Size,Prefix)==Result::Repeated && !Allocations && Offset==Prefix);
    assert(Poll(Id,Serial-1,Size,Prefix-1)==Result::Failed && !Allocations);
    assert(Poll(Id,Serial-1,Size,Size-1)==Result::Failed && Offset==Prefix);
    assert(Poll(Id,0,Limit+1,Size)==Result::Failed && !Offset && !Allocations);
    assert(Poll(Id,0,-1,Size)==Result::Failed && !Offset && !Allocations);
    assert(Poll(Id,Serial-1,Size,Size)==Result::Copied && Offset==Size && Allocations==1);
    assert(!std::memcmp(Data,Bytes.data(),Size) && Frame.Open(Bytes.data(),Size));
    // Even the highest accepted serial from another session cannot hide a restart.
    assert(Poll(Id==1 ? 2 : 1,~U32(0),Size,Size)==Result::Copied && Frame.Open(Bytes.data(),Size));
    // Fresh prefix, damaged payload. The live validator must still reject it.
    const std::size_t Base=std::memcmp(Data,"KXL1",4)==0 ? Envelope : 0;
    std::memset(Bytes.data()+Base+offsetof(KoopLive::Frame,Simulation),0,sizeof(U32));
    assert(!Frame.Open(Bytes.data(),Bytes.size()));
}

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
        CheckRead(Source.data()+1,Source.size()-1);
        U32 BaseSize=0;
        std::memcpy(&BaseSize,Source.data()+5,sizeof(BaseSize));
        assert(BaseSize<=Source.size()-1-KoopFrameReader::Envelope);
        CheckRead(Source.data()+1+KoopFrameReader::Envelope,BaseSize);
        if (Sample.Onsong.Rows)
        {
            const auto& Lamps=Sample.Onsong;
            assert(Lamps.Layout.Count>40 && Lamps.Layout.Count<=60 && Lamps.Layout.Spans>30);
            assert(Lamps.Layout.Power>0 && Lamps.Layout.Strength>0 && Lamps.Layout.Strength<1);
            assert(Lamps.At(0).Bulb.Local() && !Lamps.At(Lamps.Layout.Count).Valid());
            assert(!Lamps.Wire(Lamps.Layout.Spans).Valid());
            bool Graded=false;
            for (U32 K=0;K<Lamps.Layout.Spans;++K)
            {
                const auto Wire=Lamps.Wire(K);
                const auto A=Wire.Apply(0,0,0),B=Wire.Apply(1,0,0),C=Wire.Apply(.5f,-1.f,0);
                assert(std::abs(A.North+B.North-2*C.North)<.04f);
                assert(std::abs(A.East+B.East-2*C.East)<.04f);
                assert(std::abs(A.Up+B.Up-2*(C.Up+Wire.Vertical))<.02f);
                Graded|=std::abs(A.Up-B.Up)>20;
            }
            assert(Graded);
            const std::size_t Offset=std::size_t(Lamps.Rows-Source.data())-16;
            const U32 Length=16+Lamps.Bytes();
            assert(Offset+Length<=Source.size());
            KoopOnsong::Batch Clip;
            for (U32 N=0;N<Length;++N)
                assert(!Clip.Open(Source.data()+Offset,N) && !Clip.Rows);
            const U32 FirstWire=16+Lamps.Layout.Count*20;
            U32 Damaged=0;
            for (U32 I=0;I<Length;I+=4)
            {
                if (I>=36 && (I<FirstWire || I>=FirstWire+36)) continue;
                auto* At=Source.data()+Offset+I;
                U32 Old;
                std::memcpy(&Old,At,4);
                std::memset(At,255,4);
                KoopLayers::Frame Broken;
                assert(!Open(Broken) && !Broken.Onsong.Rows);
                std::memcpy(At,&Old,4);
                ++Damaged;
            }
            assert(Damaged==18);
            std::cout<<"ONS1: "<<Lamps.Layout.Count<<" bulbs, "<<Lamps.Layout.Spans
                     <<" sheared spans, "<<Damaged<<" damaged fields rejected.\n";
            continue;
        }
        if (Sample.Windbreaks.Count)
        {
            const auto& Trees=Sample.Windbreaks;
            const auto Road=Trees.At(0),Field=Trees.At(1);
            assert(Trees.Count==2 && Road.Kind==0 && Field.Kind==1 && Road.Season==2.f);
            assert(Road.East==1000.f && Field.LocalNorth==.125f && Field.Tint[0]==1.f);
            // A yaw followed by a ground grade must agree with the local
            // Y shear on both source axes and on an arbitrary branch.
            for (const auto& Tree : {Road,Field})
            {
                for (const auto& P : {std::pair<float,float>{1.f,0.f},{0.f,1.f},{-1.63f,2.4f}})
                {
                    const float N=Tree.Width*(Tree.C*P.first+Tree.S*P.second);
                    const float E=Tree.Width*(Tree.C*P.second-Tree.S*P.first);
                    assert(std::abs(Tree.LocalNorth*P.first+Tree.LocalEast*P.second-
                                    N*Tree.GradeNorth()-E*Tree.GradeEast())<.000001f);
                }
            }
            const auto Offset=Trees.Bytes-Source.data();
            for (int I=0;I<15;++I)
            {
                auto Copy=Source;
                std::memset(Copy.data()+Offset+4*I,255,4);
                KoopLayers::Frame Damaged;
                assert(!Damaged.Open(Copy.data()+1,Copy.size()-1) && !Damaged.Windbreaks.Bytes);
            }
            KoopWindbreaks::Batch Bad;
            assert(!Bad.Open(Trees.Bytes,119));
            assert(!Road.Valid(61) && !Field.Valid(67));
            auto Wrong=Road;
            Wrong.Season=1.75f;
            assert(!Wrong.Valid(1));
            Wrong=Field;
            Wrong.LocalEast=1.f;
            assert(!Wrong.Valid(1));
            std::cout<<"WBR1: two seasonal rows, ground shear and 15 damaged fields checked.\n";
            continue;
        }
        if (Sample.Shops.Count)
        {
            const auto& Shops=Sample.Shops;
            assert(Shops.Count==3 && !Sample.Fixtures.Count && !Sample.Secondary.Items);
            const auto Box=Shops.At(0),Door=Shops.At(1),Wall=Shops.At(2);
            assert(Box.Kind==0 && Box.North==-99900.f && Box.East==1600.f && Box.Up==350.f);
            assert(Box.Width==3.f && Box.Depth==50.f && Box.S==1.f);
            assert(Door.Kind==3 && Door.S==-1.f && Door.Depth==1.f && Door.Height==.875f && Door.Tint[0]==.38f);
            assert(Wall.Kind==13 && Wall.Tint[2]==2.f && Wall.Spill[0]==.028f);
            auto Night=Wall;
            Night.Spill[1]=0.f;
            Night.Spill[0]=.012f;
            assert(KoopShops::SameTransform(Night,Wall) && !KoopShops::SameLight(Night,Wall));
            auto Swing=Door;
            Swing.S=0.f;
            Swing.C=1.f;
            assert(!KoopShops::SameTransform(Swing,Door) && KoopShops::SameLight(Swing,Door));
            auto Brighter=Box;
            Brighter.Tint[2]+=.07f;
            assert(KoopShops::SameTransform(Brighter,Box) && !KoopShops::SameLight(Brighter,Box));
            auto Deeper=Door;
            Deeper.Depth=.94f;
            assert(!KoopShops::SameTransform(Deeper,Door) && KoopShops::SameLight(Deeper,Door));
            const auto Offset=std::size_t(Shops.Bytes-Source.data());
            for (U32 I=0;I<15;++I)
            {
                auto Copy=Source;
                std::memset(Copy.data()+Offset+4*I,255,4);
                KoopLayers::Frame Damaged;
                assert(!Damaged.Open(Copy.data()+1,Copy.size()-1) && !Damaged.Shops.Bytes);
            }
            KoopShops::Batch BadRows;
            assert(!BadRows.Open(Shops.Bytes,179) && !BadRows.Open(Shops.Bytes,129*sizeof(KoopShops::Row)));
            auto Unsorted=Source;
            Unsorted[Offset]=10;
            assert(!BadRows.Open(Unsorted.data()+Offset,180));
            std::cout<<"SHP1: paired shutter, moving door and lit frame, 15 damaged fields rejected.\n";
            continue;
        }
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
