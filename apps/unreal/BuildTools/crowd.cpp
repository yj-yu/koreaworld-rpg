#include "../Source/KOOPWorld/Public/KoopCrowd.h"

#include <algorithm>
#include <cassert>
#include <chrono>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>

using namespace KoopCrowd;
using Bytes=std::vector<Byte>;
static Bytes Read(const std::string& File)
{
    std::ifstream Stream(File,std::ios::binary);
    assert(Stream);
    return Bytes(std::istreambuf_iterator<char>(Stream),std::istreambuf_iterator<char>());
}

int main(int Argc,char** Argv)
{
    assert(Argc==2 || Argc==3);
    const std::string Path=Argv[1];
    const auto Data=Read(Path+"/Citizens.kgc");
    const auto Envelope=Read(Path+"/Layer.kxl");
    Collection C;
    assert(!C.Open(nullptr,Data.size(),95));
    assert(!C.Open(Data.data(),Data.size(),94));
    assert(C.Open(Data.data(),Data.size(),95));
    assert(C.Rigs.size()>=9 && C.Session==95);
    for (std::size_t End=0;End<88;End++) assert(!C.Open(Data.data(),End,95));
    for (std::size_t Offset:{0u,4u,8u,12u,16u,48u,52u,56u,60u,72u,96u,100u})
    {
        auto Corrupt=Data;
        std::memset(Corrupt.data()+Offset,255,4);
        assert(!C.Open(Corrupt.data(),Corrupt.size(),95));
        assert(C.Rigs.size()>=9 && C.Session==95);
    }
    assert(!C.Open(Data.data(),Data.size()-1,95));

    KoopLayers::Frame F;
    for (std::size_t End=0;End<Envelope.size();++End) assert(!F.Open(Envelope.data(),End));
    assert(F.Open(Envelope.data(),Envelope.size()));
    assert(F.Count==2 && F.Base.State.Count==3 && F.Base.State.Session==95);
    const auto A=F.At(0);
    assert(A.Index==1 && std::abs(A.Phase-.6f)<1e-5f && A.Weight==.375f &&
        A.Next==27 && std::abs(A.From-26.5f)<1e-5f);
    const auto B=F.At(1);
    assert(B.Index==2 && B.Phase==.875f && B.Weight==0);
    const std::size_t Offset=std::size_t(F.Motion-Envelope.data());
    for (const std::size_t I:{0u,4u,8u,12u,16u,20u,24u,28u,32u,36u})
    {
        auto Bad=Envelope;
        std::memset(Bad.data()+Offset+I,255,4);
        assert(!F.Open(Bad.data(),Bad.size()));
        assert(!F.Count && !F.Motion && !F.Base.State.Serial);
    }
    auto Bad=Envelope;
    Bad[Offset]=0; // vehicle
    assert(!F.Open(Bad.data(),Bad.size()));
    Bad=Envelope;
    Bad[Offset+20]=1; // duplicate
    assert(!F.Open(Bad.data(),Bad.size()));
    Bad=Envelope;
    Bad[Offset+12]=28; // jumps into waving from seated
    assert(!F.Open(Bad.data(),Bad.size()));
    Bad=Envelope;
    Bad.push_back(1);
    assert(!F.Open(Bad.data(),Bad.size()));
    const auto Plain=Read(Path+"/Plain.kwf");
    assert(F.Open(Plain.data(),Plain.size()) && !F.Count && F.Base.State.Serial==7);
    assert(F.Interior.Count==1 && F.Interior.Shows(0) && !F.Interior.Shows(1));
    {
        const auto Room=Read(Path+"/Foyer.kxl"),Outside=Read(Path+"/Outdoors.kxl");
        const auto Largest=Read(Path+"/LastHall.kxl");
        assert(F.Open(Room.data(),Room.size()) && F.Base.Room.Serial==8);
        assert(F.Interior.Count==6 && F.Interior.Shows(0) && !F.Interior.Shows(1) && F.Interior.Shows(5));
        assert(F.Open(Largest.data(),Largest.size()) && F.Interior.Shows(31) && !F.Interior.Shows(32));
        for (const auto Value:{0u,1u,33u,0xffffffffu})
        {
            auto Invalid=Room;
            std::memcpy(Invalid.data()+Invalid.size()-8,&Value,4);
            assert(!F.Open(Invalid.data(),Invalid.size()));
        }
        for (const auto Bits:{0u,2u,65u,0xffffffffu})
        {
            auto Invalid=Room;
            std::memcpy(Invalid.data()+Invalid.size()-4,&Bits,4);
            assert(!F.Open(Invalid.data(),Invalid.size()));
        }
        const auto Tray=Read(Path+"/Dishes.kxl");
        assert(F.Open(Tray.data(),Tray.size()) && F.Base.Room.Serial==8 && F.Serving==3);
        for (const auto End:{4u,8u})
        {
            auto Invalid=Tray;
            std::memset(Invalid.data()+Invalid.size()-End,0,4);
            assert(!F.Open(Invalid.data(),Invalid.size()));
        }
        for (const auto* Name:{"/TableOutside.kxl","/TrayHall.kxl","/HallTray.kxl"})
        {
            const auto Invalid=Read(Path+Name);
            assert(!F.Open(Invalid.data(),Invalid.size()));
        }
        assert(!F.Open(Outside.data(),Outside.size()));
        assert(F.Open(Plain.data(),Plain.size()) && F.Interior.Visible==1 && F.Serving==0);
    }
    assert(F.Open(Envelope.data(),Envelope.size()));
    for (const int Mask : {2,3})
    {
        const auto Windows=Read(Path+"/Windows"+std::to_string(Mask)+".kxl");
        KoopLayers::Frame View;
        assert(Windows.size()>=20); // length field and four rate values
        assert(View.Open(Windows.data(),Windows.size()) && View.Count==(Mask==2 ? 0u:2u));
        assert(View.Rates[0]>.4f && View.Rates[2]<.24f && View.Rates[3]>.85f);
        for (std::size_t I=0;I<4;I++)
        {
            auto Broken=Windows;
            std::memset(Broken.data()+Broken.size()-16+I*4,255,4);
            assert(!View.Open(Broken.data(),Broken.size()) && !View.Count);
        }
        auto Short=Windows;
        Short.at(Short.size()-20)=12;
        Short.resize(Short.size()-4);
        assert(!View.Open(Short.data(),Short.size()));
        assert(View.Open(Plain.data(),Plain.size()) && View.Rates[2]==.36f);
    }
    U32 Length,Row;
    for (const char* Key:{"a","_1","b_","a_-1","a_01","a_48","a_7g","none_111"})
        assert(!KoopLayers::Split(Key,Length,Row));
    assert(!C.Find("invalid_0",Row));
    std::size_t Count=0;
    float MaxError=0.f,MaxNormal=0.f;
    for (const auto& R:C.Rigs) for (U32 I=0;I<48;++I)
    {
        const auto Name=std::string(R.Name)+"_"+std::to_string(I);
        assert(C.Find(Name.c_str(),Row)==&R && Row==I);
        const auto BytesNow=Read(Path+"/"+Name);
        const auto End=KoopLayers::NextRow(I);
        const auto BytesNext=Read(Path+"/"+R.Name+"_"+std::to_string(End));
        KoopGeometry::View Now,Next;
        assert(Now.Open(BytesNow.data(),BytesNow.size()) && Next.Open(BytesNext.data(),BytesNext.size()));
        assert(Now.Vertices==R.Rest.size() && Now.Indices==R.Triangles.size());
        for (U32 J=0;J<Now.Indices;++J) assert(Now.Index(J)==R.Triangles[J]);
        const Gait Still{},Mid{0,.5f,0.f,0,0.f};
        const auto P=R.Sample(I,Still),Q=R.Sample(I,Mid);
        for (U32 J=0;J<Now.Vertices;++J)
        {
            const auto V=R.Skin(R.Rest[J],P,I,Still),W=Now.At(J),X=Next.At(J),Y=R.Skin(R.Rest[J],Q,I,Mid);
            for (int K=0;K<3;++K)
            {
                MaxError=std::max(MaxError,std::abs(V.P[K]-W.P[K]));
                MaxError=std::max(MaxError,std::abs(Y.P[K]-.5f*(W.P[K]+X.P[K])));
                MaxNormal=std::max(MaxNormal,std::abs(V.N[K]-W.N[K]));
                assert(V.Colour[K]==W.Colour[K] && std::isfinite(Y.N[K]));
            }
            ++Count;
        }
    }
    std::cout<<"[PASS] "<<C.Rigs.size()<<" families, "<<Count<<" source vertices and midpoints. Peak error "
             <<MaxError<<" cm, normal "<<MaxNormal<<std::endl;
    assert(MaxError<.001f && MaxNormal<.00005f);
    // A frame with a nonzero fade, using both clips and the wrist lift.
    const auto* Found=C.Find(F.Base.At(A.Index).Model,Row);
    assert(Found);
    // Bags in the hand depend on who stands for this kind of citizen, the lift does not.
    Rig Carrying=*Found;
    Carrying.Bag=true;
    const auto* R=&Carrying;
    const auto Expected=Read(Path+"/Transition.bin");
    assert(Expected.size()==24*R->Rest.size());
    const auto Motion=R->Sample(Row,A);
    float Peak=0;
    for (U32 J=0;J<R->Rest.size();J++)
    {
        const auto V=R->Skin(R->Rest[J],Motion,Row,A);
        float Target[6];
        std::memcpy(Target,Expected.data()+24*J,24);
        for (int K=0;K<3;++K)
        {
            Peak=std::max(Peak,std::abs(V.P[K]-Target[K]));
            assert(std::abs(V.N[K]-Target[K+3])<.00005f);
        }
    }
    assert(Peak<.001f);
    std::cout<<"[PASS] Walk, seat and bag transition "<<Peak<<" cm. Legacy packets and unknown blocks accepted."<<std::endl;
    if (Argc==3)
    {
        const auto All=Read(Path+"/Busan.bin");
        std::size_t At=0,People=0,Samples=0;
        U32 Last=0;
        while (At<All.size())
        {
            assert(All.size()-At>=4);
            U32 Size;
            std::memcpy(&Size,All.data()+At,4);
            At+=4;
            assert(Size<=All.size()-At);
            KoopLayers::Frame Live;
            assert(Live.Open(All.data()+At,Size));
            assert(Live.Base.State.Session==95 && Live.Base.State.Serial>Last);
            Last=Live.Base.State.Serial;
            At+=Size;
            assert(Live.Count);
            for (U32 I=0;I<Live.Count;++I)
            {
                const auto G=Live.At(I);
                const auto Actor=Live.Base.At(G.Index);
                const auto* Body=C.Find(Actor.Model,Row);
                assert(Body);
                ++People;
                const auto PoseNow=Body->Sample(Row,G);
                for (const auto& V:Body->Rest)
                {
                    const auto Out=Body->Skin(V,PoseNow,Row,G);
                    for (int K=0;K<3;++K)
                    {
                        assert(std::isfinite(Out.P[K]) && std::abs(Out.P[K])<350.f);
                        assert(std::isfinite(Out.N[K]) && std::abs(Out.N[K])<1.001f);
                    }
                    Samples++;
                }
            }
        }
        assert(People && Samples);
        std::cout<<"[PASS] Live packets: "<<People<<" poses, "<<Samples<<" vertices."<<std::endl;
    }
    if (std::getenv("KOOP_CROWD_TIMING"))
    {
        const auto Start=std::chrono::steady_clock::now();
        double Checksum=0;
        for (U32 Tick=0;Tick<240;++Tick) for (U32 I=0;I<64;++I)
        {
            const auto& T=C.Rigs[I%C.Rigs.size()];
            const U32 Phase=(I+Tick)%48;
            const auto Sample=T.Sample(Phase,A);
            for(const auto& V:T.Rest)
            {
                const auto Out=T.Skin(V,Sample,Phase,A);
                Checksum+=Out.P[0]+Out.P[1]+Out.P[2]+Out.N[0]+Out.N[1]+Out.N[2];
            }
        }
        const double Ms=std::chrono::duration<double,std::milli>(std::chrono::steady_clock::now()-Start).count()/240.;
        std::cout<<"[INFO] 64 characters, CPU skinning only, "<<Ms<<" ms/step, checksum "<<Checksum<<std::endl;
    }
}
