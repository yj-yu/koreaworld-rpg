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

// Test the posed vertices in world centimetres, including different widths,
// headings and rig heights. An isolated hand wave cannot pass this test.
static float PalmGap(const Collection& Table,const Bytes& BytesIn,bool Moving=true)
{
    KoopLayers::Frame Pair;
    assert(Pair.Open(BytesIn.data(),BytesIn.size()) && Pair.Count==2);
    std::vector<KoopLive::Position> Hands[2];
    for (U32 I=0;I<2;++I)
    {
        U32 Row=0;
        const auto A=Pair.Base.At(I);
        const auto* R=Table.Find(A.Model,Row);
        const auto* Cue=Pair.Gestures.Find(I);
        assert(R && (Moving ? Cue && Cue->Body && !Cue->Hands : !Cue));
        const auto G=Pair.At(I);
        auto P=R->Sample(Row,G);
        if (Moving) Cue->Apply(P.V+6*12);
        const auto W=A.Scale*Pair.AtFace(I).Width;
        const float Sign=I?-1.f:1.f; // facing west and east
        for (const auto& V:R->Rest)
        {
            if ((U32(V.UV[0])>>8)!=(I?13u:9u)) continue;
            const auto T=R->Skin(V,P,Row,G);
            Hands[I].push_back({A.At.X+Sign*T.P[1]*W,A.At.Y-Sign*T.P[0]*W,A.At.Z+T.P[2]*A.Scale});
        }
        assert(Hands[I].size()>5);
    }
    float Gap=1e6f;
    for (const auto& A:Hands[0]) for (const auto& B:Hands[1])
    {
        const KoopLive::Position V{A.X-B.X,A.Y-B.Y,A.Z-B.Z};
        Gap=std::min(Gap,KoopLive::Dot(V,V));
    }
    return std::sqrt(Gap);
}

static void CheckGestures(const std::string& Root)
{
    assert(!(KoopLayers::Supported(true)&KoopLayers::GestureData));
    assert(KoopLayers::Supported(true,true)&KoopLayers::GestureData);
    const auto Data=Read(Root+"Gestures.kxl"),Fallback=Read(Root+"Crowd.kxl");
    KoopLayers::Frame Packet,Original;
    assert(Packet.Open(Data.data(),Data.size()) && Original.Open(Fallback.data(),Fallback.size()));
    const auto& F=Packet.Base.State;
    const auto* Cue=Packet.Gestures.Find(0);
    assert(Cue && Cue->Hands && Cue->Body && !Packet.Gestures.Find(1));
    const auto* Simple=Original.Gestures.Find(0);
    assert(Simple && Simple->Body && !Simple->Hands);
    assert(!std::memcmp(Cue->Body,Simple->Body,8*24));
    const auto A=Packet.Base.At(0);
    U32 Length,Row;
    assert(KoopLayers::Split(A.Model,Length,Row));
    const auto G=Packet.At(0);
    Closeup Guest;
    assert(Guest.Set(Row,G,Packet.AtFace(0),A.Id,Cue));
    assert(Guest.Action==Cue && Guest.Curves.W[4]==.3f && Cue->H.Jaw==.22f);

    const auto Pack=Read(Root+"Citizens.kgc");
    Collection Table;
    assert(Table.Open(Pack.data(),Pack.size(),F.Session));
    const float Contact=PalmGap(Table,Read(Root+"Greeting.kxl")),Returning=PalmGap(Table,Read(Root+"Return.kxl"));
    const float Apart=PalmGap(Table,Read(Root+"Released.kxl"),false);
    assert(Contact<3 && Apart>45 && Contact<Returning && Returning<Apart);
    std::cout<<"[PASS] Palm gap in cm "<<Contact<<" at greeting, "<<Returning<<" returning and "<<Apart<<" after release\n";
    const auto* R=Table.Find(A.Model,Row);
    assert(R);
    const auto Base=R->Sample(Row,G);
    auto Live=Base;
    Cue->Apply(Live.V+6*12);
    for (U32 I=0;I<20;++I)
    {
        const bool Same=!std::memcmp(Base.V+I*12,Live.V+I*12,12*sizeof(float));
        if (I<10 || I>=14) assert(Same); // the left arm, feet and torso stay put
        if (I==12 || I==13) assert(!Same);
    }

    const auto* Ticket=Packet.Closeup(0);
    assert(Ticket && Ticket->Revision==Cue->H.Revision);
    const std::string Path=Root+"Close"+std::to_string(Ticket->Slot)+"/";
    const auto B=Read(Path+"Outfit.kwo"),M=Read(Path+"Expression.kwe"),H=Read(Path+"Hands.kwh");
    KoopOutfit::View V;
    KoopExpression::View Curves;
    KoopSocial::Fit Fit;
    assert(V.Open(B.data(),B.size(),F.Session,Ticket->Revision));
    assert(Curves.Open(M.data(),M.size(),V,F.Session));
    assert(!Fit.Open(H.data(),H.size(),V,F.Session+1,Curves));
    assert(!Fit.Open(H.data(),H.size()-1,V,F.Session,Curves));
    for (const U32 At:{8u,12u,16u,20u,24u,28u,32u,36u,40u,64u,68u})
    {
        Bytes Invalid=H;
        std::memset(Invalid.data()+At,0xff,4);
        assert(!Fit.Open(Invalid.data(),Invalid.size(),V,F.Session,Curves));
    }
    assert(Fit.Open(H.data(),H.size(),V,F.Session,Curves));
    float Far=0,Open=0;
    U32 Points=0,Changes=0;
    const auto Arm=[&](U32 I,KoopLive::Position P,KoopLive::Position N)
    {
        assert(I<V.Vertices(false) && KoopOutfit::Within(P,120) && KoopOutfit::Within(N,2.5f));
        Far=std::max(Far,std::sqrt(KoopLive::Dot(P,P)));
        if (KoopLive::Dot(P,P)>1) ++Points;
    };
    Fit.Move(Simple,Arm);
    auto Other=*Cue;
    ++Other.H.Revision;
    Fit.Move(&Other,Arm);
    assert(!Points);
    Fit.Move(Cue,Arm);
    Fit.Express(Cue->H.Jaw,0,[&](const KoopExpression::Delta& D,float W)
    {
        assert(D.Index<Curves.Vertices());
        Open=std::max(Open,W*std::sqrt(KoopLive::Dot(D.Point,D.Point)));
        ++Changes;
    });
    assert(Far>10 && Far<100 && Points>100 && Changes>100 && Open>.01f && Open<1);
    assert(!Fit.Open(nullptr,0,V,F.Session,Curves));
    Points=0;
    Fit.Move(Cue,Arm);
    assert(!Points);
    std::cout<<"[PASS] Social movement "<<Far<<" cm, "<<Open<<" cm jaw, "<<Changes<<" facial points.\n";
}

int main(int Argc,char** Argv)
{
    assert(Argc==2);
    assert(!(KoopLayers::Supported(true)&16) && (KoopLayers::Supported(true,true)&16));
    const std::string Root=std::string(Argv[1])+"/";
    CheckGestures(Root);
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
    for (unsigned I=0;I<24;++I)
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
    std::cout<<"[PASS] "<<Phases<<" walk, idle, run and gaze samples. Rejected 24 mismatched closeups and gestures.\n";
}
