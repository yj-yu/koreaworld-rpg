#include "../Source/KOOPWorld/Public/KoopCloseup.h"
#include "../Source/KOOPWorld/Public/KoopPalette.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>

using namespace KoopCrowd;
using Bytes=std::vector<Byte>;
static Bytes Read(const std::string& Path)
{
    std::ifstream File(Path,std::ios::binary);
    assert(File);
    return Bytes(std::istreambuf_iterator<char>(File),std::istreambuf_iterator<char>());
}

int main(int Argc,char** Argv)
{
    assert(Argc==2);
    assert(!(KoopLayers::Supported(true)&16) && (KoopLayers::Supported(true,true)&16));
    const std::string Root=std::string(Argv[1])+"/";
    const Bytes Data=Read(Root+"Near.kxl");
    KoopLayers::Frame Packet;
    assert(Packet.Open(Data.data(),Data.size()));
    assert(Packet.Fitted==2 && Packet.Count==2 && !Packet.Closeup(2));
    for (U32 I=0;I<Packet.Fitted;++I)
    {
        const auto& Ticket=*Packet.Closeup(I);
        const auto& F=Packet.Base.State;
        const std::string Path=Root+"Close"+std::to_string(Ticket.Slot)+"/";
        const auto B=Read(Path+"Outfit.kwo"),M=Read(Path+"Expression.kwe"),P=Read(Path+"Palette.kwp");
        KoopOutfit::View V;
        assert(!V.Open(B.data(),B.size(),F.Session+1,Ticket.Revision));
        assert(!V.Open(B.data(),B.size(),F.Session,Ticket.Revision+1));
        assert(V.Open(B.data(),B.size(),F.Session,Ticket.Revision));
        KoopExpression::View Curves;
        KoopPalette::View Palette;
        assert(Curves.Open(M.data(),M.size(),V,F.Session));
        assert(Palette.Open(P.data(),P.size(),V,F.Session));
        assert(V.Vertices(false)>0 && V.Vertices(true)>10000 && Curves.Vertices()>0);
        const auto FaceAt=Packet.AtFace(I);
        const auto A=Packet.Base.At(I);
        assert(A.Type==1 && A.Id==Ticket.Id);
        U32 Length,Row;
        assert(KoopLayers::Split(A.Model,Length,Row));
        Closeup Guest;
        assert(Guest.Set(Row,Packet.At(I),FaceAt,A.Id));
        assert(std::abs(Guest.Yaw+FaceAt.Yaw)<1.e-6f);
        if (I==0)
        {
            assert(Guest.Current.A==3 && Guest.Current.B==4 &&
                std::abs(Guest.Current.Alpha-.6f)<1.e-5f);
            assert(Guest.Weight==.375f && Guest.Previous.A==26 && Guest.Previous.B==27);
        }
        else assert(Guest.Current.A==47 && Guest.Current.B==32);
        std::cout<<"slot "<<Ticket.Slot<<" revision "<<Ticket.Revision<<" body "<<V.Vertices(false)
            <<" head "<<V.Vertices(true)<<" moving "<<Curves.Vertices()<<"\n";
    }
    for (unsigned I=0;I<12;++I)
    {
        auto Bad=Read(Root+"Bad"+std::to_string(I)+".kxl");
        assert(!Packet.Open(Bad.data(),Bad.size()));
        assert(!Packet.Fitted && !Packet.Closeup(0));
    }
    U32 Phases=0;
    for (U32 Row=0;Row<48;++Row)
    {
        for (U32 J=0;J<=256;++J)
        {
            Closeup Guest;
            Face Look;
            Look.Time=J*.145f;
            Look.Yaw=J/128.f-1;
            Look.Smile=-Look.Yaw;
            Look.Posture=J/256.f;
            const Gait G{0,J/256.f,0,0,0};
            if (Row>=20 && Row<32) { assert(!Guest.Set(Row,G,Look,7));continue; }
            assert(Guest.Set(Row,G,Look,7));
            const float Tilt=Look.Posture<.5f ? -.14f*Look.Posture : .44f*(Look.Posture-.5f);
            assert(std::abs(Guest.Pitch+Tilt*1.25f)<1.e-6f);
            const Step& S=Guest.Current;
            assert(S.A<48 && S.B<48 && S.Alpha>=0 && S.Alpha<1);
            const U32 Base=Row>=32?32:Row>=16?16:0;
            assert(S.A/16==Base/16 && S.B==Base+(S.A+1)%16);
            const float Expected=std::fmod((float(Row-Base)+G.Phase)*(Base==16 ? 4 : 1),16.f);
            assert(std::abs(Expected-(S.A-Base+S.Alpha))<1.e-5f);
            for (const float V:Guest.Curves.W) assert(V>=-1 && V<=1);
            assert(Guest.Curves.W[0]+Guest.Curves.W[1]<=1.00001f);
            ++Phases;
        }
    }
    std::cout<<"[PASS] "<<Phases<<" walk, idle, run and gaze samples. Rejected all 12 mismatched closeups.\n";
}
