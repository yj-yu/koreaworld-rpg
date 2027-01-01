#include "../Source/KOOPWorld/Public/KoopCloseup.h"
#include "../Source/KOOPWorld/Public/KoopPalette.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
#include <utility>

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
using Palm=std::vector<KoopLive::Position>;
static void ReadHands(const Collection& Table,const KoopLayers::Frame& Pair,Palm (&Hands)[2],bool Moving,bool OtherSide)
{
    assert(Pair.Count==2);
    for (U32 I=0;I<2;++I)
    {
        U32 Row=0;
        const auto A=Pair.Base.At(I);
        const auto* R=Table.Find(A.Model,Row);
        const auto* Cue=Pair.Gestures.Find(I);
        assert(R && (Moving ? Cue && Cue->Body && !Cue->Hands : !Cue));
        const auto G=Pair.At(I);
        auto P=R->Sample(Row,G);
        if (Moving) Cue->Apply(P.V);
        const auto F=Pair.AtFace(I);
        const auto W=A.Scale*F.Width;
        const Expression E(F,A.Id,Cue);
        const float Yaw=A.Yaw*.01745329252f,C=std::cos(Yaw),S=std::sin(Yaw);
        for (const auto& V:R->Rest)
        {
            if ((U32(V.UV[0])>>8)!=((bool(I)!=OtherSide)?13u:9u)) continue;
            const auto T=R->Detailed ? E.Skin(*R,V,P,Row,G,F) : R->Skin(V,P,Row,G);
            Hands[I].push_back({A.At.X+(C*T.P[0]-S*T.P[1])*W,A.At.Y+(S*T.P[0]+C*T.P[1])*W,
                A.At.Z+T.P[2]*A.Scale});
        }
        assert(Hands[I].size()>5);
    }
}

static float PalmGap(const Collection& Table,const Bytes& BytesIn,bool Moving=true,bool OtherSide=false)
{
    KoopLayers::Frame Pair;
    assert(Pair.Open(BytesIn.data(),BytesIn.size()));
    Palm Hands[2];
    ReadHands(Table,Pair,Hands,Moving,OtherSide);
    float Gap=1e6f;
    for (const auto& A:Hands[0]) for (const auto& B:Hands[1])
    {
        const KoopLive::Position V{A.X-B.X,A.Y-B.Y,A.Z-B.Z};
        Gap=std::min(Gap,KoopLive::Dot(V,V));
    }
    return std::sqrt(Gap);
}

static void CheckEmbrace(const Collection& Table,const Bytes& Data)
{
    KoopLayers::Frame Pair;
    assert(Pair.Open(Data.data(),Data.size()));
    for (const bool Side:{false,true})
    {
        Palm Hands[2];
        ReadHands(Table,Pair,Hands,true,Side);
        float Height[2]{};
        for (U32 I=0;I<2;++I)
        {
            const auto Other=Pair.Base.At(1-I).At;
            float Reach=0;
            for (const auto& Point:Hands[I])
            {
                // The fixture faces east and west along the engine's Y axis.
                Reach+=Point.Y-Other.Y;
                Height[I]+=Point.Z-Other.Z;
            }
            Reach*=(I?-1.f:1.f)/float(Hands[I].size());
            Height[I]/=float(Hands[I].size());
            // Both hands must wrap past the other person's centre,
            // without crossing through the torso or floating far behind.
            std::cout<<"Embrace reach in cm "<<Reach<<" at height "<<Height[I]<<std::endl;
            assert(Reach>1.f && Reach<18.f);
        }
        assert(Height[1]>Height[0]+13.f);
    }
}

static void CheckNeck(const Bytes& Data,const KoopOutfit::View& V,U32 Session)
{
    Neck Collar;
    assert(!Collar.Open(Data.data(),Data.size(),V,Session+1));
    assert(!Collar.Open(Data.data(),Data.size()-1,V,Session));
    for (const auto I:{0u,4u,8u,12u,16u,20u,24u,27u})
    {
        auto Test=Data;
        Test.at(I)^=255;
        if (I==24) Test.at(25)=255;
        assert(!Collar.Open(Test.data(),Test.size(),V,Session));
    }
    auto Repeated=Data;
    std::memcpy(Repeated.data()+28,Data.data()+24,4);
    assert(!Collar.Open(Repeated.data(),Repeated.size(),V,Session));
    assert(Collar.Open(Data.data(),Data.size(),V,Session));
    using P=KoopLive::Position;
    std::vector<P> Points,Normals;
    for (U32 I=0;I<V.Vertices(false);++I)
    {
        const auto B=V.Point(false,16,I);
        Points.push_back(B.Point);
        Normals.push_back(B.Normal);
    }
    const auto Rest=Points,Before=Normals;
    Closeup G;
    G.Current={16,17,.75f};
    G.Previous={1,2,.5f};
    G.Weight=.25f;
    Collar.Turn(V,G,Points,Normals);
    assert(!std::memcmp(Rest.data(),Points.data(),Points.size()*sizeof(P)));
    G.Yaw=-.68f;
    G.Pitch=-.16f;
    Collar.Turn(V,G,Points,Normals);
    P Origin{};
    for (const auto& Row:{std::pair<U32,float>{16,.1875f},{17,.5625f},{1,.125f},{2,.125f}})
    {
        const P At=V.Transform(Row.first).Origin;
        Origin.X+=At.X*Row.second;
        Origin.Y+=At.Y*Row.second;
        Origin.Z+=At.Z*Row.second;
    }
    U32 Turned=0,Pinned=0;
    // Check against the rigid head transform, including the pitch axis.
    for (std::size_t At=24;At<Data.size();At+=4)
    {
        const auto I=KoopOutfit::Read<std::uint16_t>(Data.data()+At);
        const auto W=Data[At+2]/255.f;
        if (W==1) ++Pinned;
        const auto Check=[&](P Start,P Result,P O)
        {
            const double X=Start.X-O.X,Y=Start.Y-O.Y,Z=Start.Z-O.Z;
            const double Tilt=std::cos(double(G.Pitch))*X+std::sin(double(G.Pitch))*Z;
            const double A=Tilt*std::cos(double(G.Yaw))-Y*std::sin(double(G.Yaw));
            const double B=Tilt*std::sin(double(G.Yaw))+Y*std::cos(double(G.Yaw));
            const double C=Z*std::cos(double(G.Pitch))-X*std::sin(double(G.Pitch));
            assert(std::abs(Result.X-Start.X-W*(A-X))<.0001);
            assert(std::abs(Result.Y-Start.Y-W*(B-Y))<.0001);
            assert(std::abs(Result.Z-Start.Z-W*(C-Z))<.0001);
        };
        Check(Rest[I],Points[I],Origin);
        Check(Before[I],Normals[I],{});
        ++Turned;
    }
    assert(Pinned>10 && Turned>Pinned && Turned<Points.size()/2);
    assert(!Collar.Open(nullptr,0,V,Session));
    Points=Rest;
    Collar.Turn(V,G,Points,Normals);
    assert(!std::memcmp(Rest.data(),Points.data(),Points.size()*sizeof(P)));
    std::cout<<"[PASS] Fitted head: "<<Pinned<<" seam vertices, "<<Turned<<" moving neck points\n";
}

static void CheckHandset(const std::string& Root,const Collection& Table)
{
    using KoopLive::Position;
    assert(!(KoopLayers::Supported(true,true)&KoopLayers::HandsetData));
    assert(KoopLayers::Supported(true,true,true)&KoopLayers::HandsetData);
    const auto Mesh=Read(Root+"Handset.khp");
    KoopSocial::Handset Phone;
    assert(!Phone.Open(Mesh.data(),Mesh.size(),Table.Session+1));
    assert(!Phone.Open(Mesh.data(),Mesh.size()-1,Table.Session));
    auto Invalid=Mesh;
    Invalid.back()=255;
    assert(!Phone.Open(Invalid.data(),Invalid.size(),Table.Session));
    assert(Phone.Open(Mesh.data(),Mesh.size(),Table.Session));
    assert(Phone.Points.size()>30 && Phone.Indices.size()%3==0);
    const auto Photo=Read(Root+"Picture.kxl");
    KoopLayers::Frame Frame;
    assert(Frame.Open(Photo.data(),Photo.size()));
    const auto* Actor=Frame.Gestures.Find(0);
    assert(Actor && Actor->Device && !Actor->IsFlyer() && Actor->Prop(false).Valid() && Actor->Prop(true).Valid());
    const auto Lens=Actor->Prop(true);
    // Local screen normal is -X in UE. It faces back toward the photographer.
    assert(2*(Lens.Y*Lens.Y+Lens.Z*Lens.Z)-1.f>.8f);
    assert(!(KoopLayers::Supported(true,true,true)&KoopLayers::FlyerData));
    assert(KoopLayers::Supported(true,true,false,true)&KoopLayers::FlyerData);
    using KoopSocial::PropKind;
    assert(!(KoopLayers::Supported(true,true,true,true)&KoopLayers::SkewerData));
    assert(KoopLayers::Supported(true,true,false,false,true)&KoopLayers::SkewerData);
    const auto Stick=Read(Root+"Skewer.khp");
    KoopSocial::Handset Food;
    assert(!Food.Open(Stick.data(),Stick.size(),Table.Session));
    assert(!Food.Open(Stick.data(),Stick.size(),Table.Session,PropKind::Flyer));
    assert(!Food.Open(Mesh.data(),Mesh.size(),Table.Session,PropKind::Skewer));
    assert(!Food.Open(Stick.data(),Stick.size(),Table.Session+1,PropKind::Skewer));
    assert(!Food.Open(Stick.data(),Stick.size()-1,Table.Session,PropKind::Skewer));
    assert(Food.Open(Stick.data(),Stick.size(),Table.Session,PropKind::Skewer));
    const auto Hold=Read(Root+"Hold.kxl"),Bite=Read(Root+"Bite.kxl"),Street=Read(Root+"Street.kxl");
    assert(Frame.Open(Hold.data(),Hold.size()));
    const auto* Snack=Frame.Gestures.Find(0);
    assert(Snack && Snack->IsSkewer() && !Snack->IsFlyer());
    const auto LowGrip=Snack->Prop(true).Centre,LowBase=Snack->Prop(false).Centre;
    assert(Frame.Open(Bite.data(),Bite.size()));
    Snack=Frame.Gestures.Find(0);
    assert(Snack && Snack->IsSkewer() && Snack->Prop(true).Valid() && Snack->Prop(false).Valid());
    assert(Snack->Prop(true).Centre.Z>LowGrip.Z+15 && Snack->Prop(false).Centre.Z>LowBase.Z+15);
    assert(Frame.Open(Street.data(),Street.size()) && Frame.Gestures.Count==2);
    assert(Frame.Gestures.List[0].IsFlyer() && Frame.Gestures.List[1].IsSkewer());
    assert(!(KoopLayers::Supported(true,true,true,true,true,true)&KoopLayers::CupData));
    assert(KoopLayers::Supported(true,true,false,false,false,false,true)&KoopLayers::CupData);
    assert(!(KoopLayers::Supported(true,true,true,true,true,true,true)&KoopLayers::BagData));
    assert(KoopLayers::Supported(true,true,false,false,false,false,false,true)&KoopLayers::BagData);
    const char* Files[]={"Case.khp","Handbag.khp","Tote.khp","Plum.khp"};
    const PropKind Kinds[]={PropKind::Briefcase,PropKind::Handbag,PropKind::Tote,PropKind::Plum};
    for (unsigned J=0;J<4;++J)
    {
        const auto Mesh=Read(Root+Files[J]);
        KoopSocial::Handset Carry;
        assert(!Carry.Open(Mesh.data(),Mesh.size(),Table.Session,Kinds[(J+1)%4]));
        assert(!Carry.Open(Mesh.data(),Mesh.size(),Table.Session+1,Kinds[J]));
        assert(!Carry.Open(Mesh.data(),Mesh.size()-1,Table.Session,Kinds[J]));
        assert(Carry.Open(Mesh.data(),Mesh.size(),Table.Session,Kinds[J]));
    }
    assert(!(KoopLayers::Supported(true,true)&KoopLayers::ScreenData));
    assert(KoopLayers::Supported(true,true,true)&KoopLayers::ScreenData);
    for (const std::string Which:{"PhoneUp","PhoneHeld","PhoneDown"})
    {
        const auto File=Read(Root+Which+".kxl");
        assert(Frame.Open(File.data(),File.size()) && Frame.Gestures.Count==1);
        const auto& G=Frame.Gestures.List[0];
        assert(G.Reading() && G.Hands && G.Action()==3 && (G.Load()==1)==(Which=="PhoneHeld"));
        const auto A=Frame.Base.At(0);
        U32 Row=0;
        const Rig* R=Table.Find(A.Model,Row);
        const auto T=Frame.At(0);
        const auto F=Frame.AtFace(0);
        Closeup Look;
        assert(R && !Look.Set(Row,T,F,A.Id));
        assert(Look.Set(Row,T,F,A.Id,&G,R));
        const auto Step=Which=="PhoneDown" ? Look.Previous : Look.Current;
        assert(Step.A>=16 && Step.A<32 && Step.B>=16 && Step.B<32);
        if (Which=="PhoneUp") assert(Step.A==25 && Step.B==26 && Step.Alpha==.5f);
        if (Which=="PhoneDown") assert(Step.A==21 && Step.B==22 && Step.Alpha==0);
        for (const bool Fitted:{false,true})
        {
            const auto Device=G.Prop(Fitted);
            assert(Device.Valid());
            if (!G.Load()) continue;
            const auto Luggage=G.Prop(Fitted,true);
            assert(Luggage.Valid() && Device.Centre.Y>Luggage.Centre.Y);
        }
    }
    const char* Carried[]={"Briefcase","BagBase","ToteSip","BagCup","BagRain","BagCall"};
    const unsigned Styles[]={1,2,3,2,4,1};
    for (unsigned J=0;J<6;++J)
    {
        const auto Sample=Read(Root+Carried[J]+".kxl");
        assert(Frame.Open(Sample.data(),Sample.size()) && Frame.Gestures.Count==1);
        const auto& G=Frame.Gestures.List[0];
        assert(G.Load()==Styles[J] && G.OnlyBag()==(J<2) && G.TwoProps()==(J>=2));
        assert(G.IsIced()==(J==2) && G.IsCup()==(J==3) && G.IsUmbrella()==(J==4));
        if (J==4) assert(G.Canopy.Valid());
        assert(bool(G.Hands)==(J!=1) && !G.WithPhone());
        for (const bool Fitted : {false,true})
        {
            if (Fitted && !G.Hands) continue;
            const auto Right=G.Prop(Fitted,J>=2);
            assert(Right.Valid());
            if (J<2) continue;
            const auto Left=G.Prop(Fitted);
            assert(Left.Valid() && Left.Centre.Y>Right.Centre.Y);
            // A tote hangs from the shoulder. The other bags hang low.
            if (J==2) assert(Right.Centre.Z>120 && Right.Centre.Z<160);
            else assert(Left.Centre.Z>Right.Centre.Z && Right.Centre.Z<100);
        }
    }
    const auto Hot=Read(Root+"Cup.khp"),Cold=Read(Root+"Iced.khp");
    KoopSocial::Handset Drink;
    assert(!Drink.Open(Cold.data(),Cold.size(),Table.Session,PropKind::Cup));
    assert(!Drink.Open(Hot.data(),Hot.size(),Table.Session,PropKind::Iced));
    assert(!Drink.Open(Cold.data(),Cold.size(),Table.Session+1,PropKind::Iced));
    assert(!Drink.Open(Hot.data(),Hot.size()-1,Table.Session,PropKind::Cup));
    assert(Drink.Open(Hot.data(),Hot.size(),Table.Session,PropKind::Cup));
    assert(Drink.Open(Cold.data(),Cold.size(),Table.Session,PropKind::Iced));
    const auto Order=Read(Root+"Order.kxl");
    assert(Frame.Open(Order.data(),Order.size()));
    const auto* Customer=Frame.Gestures.Find(0);
    assert(Customer && Customer->IsIced() && !Customer->IsCup() && Customer->Device);
    const auto Grip=Customer->Prop(true).Centre,BaseGrip=Customer->Prop(false).Centre;
    for (bool Iced : {false,true})
    {
        const auto Sip=Read(Root+(Iced?"Straw.kxl":"Sip.kxl"));
        assert(Frame.Open(Sip.data(),Sip.size()));
        Customer=Frame.Gestures.Find(0);
        assert(Customer && Customer->IsCup()!=Iced && Customer->IsIced()==Iced);
        assert(Customer->Device && Customer->Body && Customer->Hands && !Customer->IsUmbrella());
        assert(Customer->Prop(true).Centre.Z>Grip.Z+15 && Customer->Prop(false).Centre.Z>BaseGrip.Z+15);
    }
    assert(!Customer->WithPhone());
    for (const bool Fitted : {false,true})
    {
        const auto Dual=Read(Root+(Fitted?"DrinkCall.kxl":"DrinkRead.kxl"));
        assert(Frame.Open(Dual.data(),Dual.size()) && Frame.Gestures.Count==1);
        const auto* Both=Frame.Gestures.Find(0);
        assert(Both && Both->WithPhone() && Both->IsIced()==Fitted && Both->IsCup()!=Fitted);
        for (const bool Near : {false,true})
        {
            if (Near && !Fitted) continue;
            const auto Left=Both->Prop(Near),Right=Both->Prop(Near,true);
            assert(Left.Valid() && Right.Valid());
            assert(Left.Centre.Y>Right.Centre.Y && Right.Centre.Z>Left.Centre.Z);
        }
    }
    const auto Pair=Read(Root+"Takeaway.kxl");
    assert(Frame.Open(Pair.data(),Pair.size()) && Frame.Gestures.Count==2);
    assert(Frame.Gestures.List[0].IsCup() && Frame.Gestures.List[1].IsUmbrella());
    assert(Frame.Gestures.List[1].Canopy.Valid());
    const auto Basic=Read(Root+"IcedBase.kxl");
    assert(Frame.Open(Basic.data(),Basic.size()));
    Customer=Frame.Gestures.Find(0);
    assert(Customer && Customer->IsIced() && Customer->Device && !Customer->Hands);
    assert(!(KoopLayers::Supported(true,true,true,true,true)&KoopLayers::UmbrellaData));
    assert(KoopLayers::Supported(true,true,false,false,false,true)&KoopLayers::UmbrellaData);
    const auto Cloth=Read(Root+"Umbrella.khp");
    KoopSocial::Handset Cover;
    assert(!Cover.Open(Cloth.data(),Cloth.size(),Table.Session,PropKind::Skewer));
    assert(!Cover.Open(Stick.data(),Stick.size(),Table.Session,PropKind::Umbrella));
    assert(!Cover.Open(Cloth.data(),Cloth.size(),Table.Session+1,PropKind::Umbrella));
    assert(!Cover.Open(Cloth.data(),Cloth.size()-1,Table.Session,PropKind::Umbrella));
    assert(Cover.Open(Cloth.data(),Cloth.size(),Table.Session,PropKind::Umbrella));
    assert(Cover.Points.size()==1704 && Cover.Indices.size()==8346);
    for (const auto* Stem:{"Rain","Shade","Folded","Dash","Shower"})
    {
        const auto Packet=Read(Root+Stem+".kxl");
        assert(Frame.Open(Packet.data(),Packet.size()));
        const auto* G=Frame.Gestures.Find(0);
        assert(G && G->IsUmbrella() && !G->IsFlyer() && !G->IsSkewer() && G->Device);
        const bool Fit=std::string(Stem)!="Shower";
        assert(G->Prop(false).Valid() && (G->Hands!=nullptr)==Fit && (!Fit || G->Prop(true).Valid()));
        const float Expected=std::string(Stem)=="Shade"?1.2f:std::string(Stem)=="Folded"?.57f:1.f;
        assert(std::abs(G->Canopy.Span-Expected)<1.e-5f);
        unsigned Tinted=0;
        for (auto V:Cover.Points)
        {
            const auto R=V.R;
            G->Canopy.Tint(V.R,V.G,V.B);
            if (R==255 || R==204)
            {
                assert(V.R==R && V.G==(R==255?55:44) && V.B==(R==255?13:10));
                ++Tinted;
            }
            else assert(V.R==R);
        }
        assert(Tinted==980);
    }
    for (const auto* Stem:{"Lift","Reach"})
    {
        const auto Packet=Read(Root+Stem+".kxl");
        assert(Frame.Open(Packet.data(),Packet.size()));
        const auto* G=Frame.Gestures.Find(0);
        assert(G && G->H.Moving==65u && G->Body && !G->Device && !G->IsUmbrella());
        assert((G->Hands!=nullptr)==(std::string(Stem)=="Lift"));
        assert(!Frame.Open(Packet.data(),Packet.size()-1));
    }
    const auto Paper=Read(Root+"Flyer.khp");
    KoopSocial::Handset Sheet;
    assert(!Sheet.Open(Paper.data(),Paper.size(),Table.Session));
    assert(!Sheet.Open(Mesh.data(),Mesh.size(),Table.Session,KoopSocial::PropKind::Flyer));
    assert(Sheet.Open(Paper.data(),Paper.size(),Table.Session,KoopSocial::PropKind::Flyer));
    const auto Wait=Read(Root+"Wait.kxl"),Offer=Read(Root+"Flyer.kxl"),Mixed=Read(Root+"Mixed.kxl");
    assert(Frame.Open(Wait.data(),Wait.size()));
    const auto* Rest=Frame.Gestures.Find(0);
    assert(Rest && Rest->IsFlyer() && Rest->Prop(true).Valid());
    const auto Low=Rest->Prop(true).Centre;
    assert(Frame.Open(Offer.data(),Offer.size()));
    const auto* High=Frame.Gestures.Find(0);
    assert(High && High->IsFlyer() && High->Prop(false).Valid());
    const auto Out=High->Prop(true).Centre;
    assert(Out.Z>Low.Z+8 && Out.X<Low.X-5);
    assert(Frame.Open(Mixed.data(),Mixed.size()) && Frame.Gestures.Count==2);
    assert(Frame.Gestures.List[0].IsFlyer() && !Frame.Gestures.List[1].IsFlyer());
    assert(Frame.Gestures.List[1].Legs && Frame.Gestures.List[1].Prop(true).Valid());

    const auto Distance=[](Position A,Position B)
    {
        const Position V{A.X-B.X,A.Y-B.Y,A.Z-B.Z};
        return std::sqrt(KoopLive::Dot(V,V));
    };
    // A passer approaches from each side. Check their skinned hand
    // against the top of the same sheet that the promoter is holding.
    for (bool Left : {false,true})
    {
        const auto Data=Read(Root+(Left?"TakeLeft.kxl":"TakeRight.kxl"));
        assert(Frame.Open(Data.data(),Data.size()) && Frame.Gestures.Count==2);
        const auto* Cue=Frame.Gestures.Find(0);
        const auto* Reply=Frame.Gestures.Find(1);
        assert(Cue && Cue->IsFlyer() && Reply && Reply->Body && !Reply->Device);
        Palm Hands[2];
        ReadHands(Table,Frame,Hands,true,Left);
        U32 Row=0;
        const auto A=Frame.Base.At(0);
        const auto* R=Table.Find(A.Model,Row);
        assert(R);
        const auto F=Frame.AtFace(0);
        const auto P=Cue->Prop(false).OnCrowd(R->Waist,R->HeadZ,Expression(F,A.Id,Cue).Bend,F.Width,A.Scale);
        // The free edge is 12.9 cm up the local Z axis from the grip.
        const float X=P.Centre.X+25.8f*(P.X*P.Z+P.W*P.Y);
        const float Y=P.Centre.Y+25.8f*(P.Y*P.Z-P.W*P.X);
        const float Z=P.Centre.Z+12.9f-25.8f*(P.X*P.X+P.Y*P.Y);
        const float Yaw=A.Yaw*.01745329252f,C=std::cos(Yaw),S=std::sin(Yaw);
        const Position Edge{A.At.X+C*X-S*Y,A.At.Y+S*X+C*Y,A.At.Z+Z};
        float Gap=1e6f;
        for (const auto& V:Hands[1]) Gap=std::min(Gap,Distance(Edge,V));
        std::cout<<"Passing hand to flyer edge in cm "<<Gap<<std::endl;
        assert(Gap<6.f);
    }
    Position First{};
    for (U32 Left=0;Left<4;++Left) for (U32 Owner=0;Owner<2;++Owner)
    {
        const auto Data=Read(Root+std::to_string(Left)+(Owner?"Receive.kxl":"Offer.kxl"));
        assert(Frame.Open(Data.data(),Data.size()) && Frame.Gestures.Count==2);
        const auto* Cue=Frame.Gestures.Find(Owner);
        assert(Cue && Cue->Device && !Cue->Hands && !Frame.Gestures.Find(1-Owner)->Device);
        const auto A=Frame.Base.At(Owner);
        const auto F=Frame.AtFace(Owner);
        U32 Row=0;
        const auto* Rig=Table.Find(A.Model,Row);
        assert(Rig);
        const auto P=Cue->Prop(false).OnCrowd(Rig->Waist,Rig->HeadZ,Expression(F,A.Id,Cue).Bend,F.Width,A.Scale);
        const float Sign=Owner?-1.f:1.f;
        const Position Centre{A.At.X+Sign*P.Centre.Y,A.At.Y-Sign*P.Centre.X,A.At.Z+P.Centre.Z};
        if (!Owner) First=Centre;
        else assert(Distance(Centre,First)<.1f);
        // Test against the actual skinned hands, including the two different
        // body widths and heights, on both sides of the ownership change.
        for (U32 I=0;I<2;++I)
        {
            const auto B=Frame.Base.At(I);
            const auto* R=Table.Find(B.Model,Row);
            assert(R);
            const auto G=Frame.At(I);
            auto Live=R->Sample(Row,G);
            Frame.Gestures.Find(I)->Apply(Live.V);
            const float Width=B.Scale*Frame.AtFace(I).Width*(I?-1.f:1.f);
            float Gap=1e6f;
            for (const auto& V:R->Rest)
            {
                const U32 Hand=(Left & (1u<<I))?9u:13u;
                if ((U32(V.UV[0])>>8)!=Hand) continue;
                const auto T=R->Skin(V,Live,Row,G);
                Gap=std::min(Gap,Distance(Centre,{B.At.X+Width*T.P[1],B.At.Y-Width*T.P[0],B.At.Z+B.Scale*T.P[2]}));
            }
            std::cout<<"Hand "<<I<<" to phone centre in cm "<<Gap<<std::endl;
            assert(Gap<3.f);
        }
    }
    std::cout<<"[PASS] One handset, handoff, crowd and fitted portrait grip\n";
}

static void CheckRescue(const std::string& Root,const Collection& Table)
{
    float Fall=0,Down=0,Sitting=0;
    for (const std::string Which:{"Fall","Down","Sitting","Upright","Stretcher"})
    {
        const auto File=Read(Root+Which+".kxl");
        KoopLayers::Frame Frame;
        assert(Frame.Open(File.data(),File.size()));
        const auto* Cue=Frame.Gestures.Find(0);
        U32 Row=0;
        const auto A=Frame.Base.At(0);
        const auto* R=Table.Find(A.Model,Row);
        assert(R && Row==16 && Cue && Cue->Legs && !Cue->FittedLegs && !Cue->Device);
        const auto G=Frame.At(0);
        auto P=R->Sample(Row,G);
        Cue->Apply(P.V);
        auto Face=Frame.AtFace(0);
        assert(R->Detailed);
        if (Which!="Upright") assert(GroundContact::Reclining(Cue));
        float Top=-1e5f;
        for (const U32 Season:{0u,U32(Midseason),U32(Winter)})
        {
            Face.Flags=Season;
            float Palm[2]{},Tip[]={1e5f,1e5f};
            U32 Count[2]{};
            GroundContact Ground(Cue,P);
            const Expression E(Face,A.Id,Cue,Ground.Closed);
            float Low=1e5f;
            for (U32 I=0;I<R->Rest.size();++I)
            {
                const auto X=E.Skin(*R,E.Animate(*R,I),P,Row,G,Face);
                Ground.Include(X.P[2]);
                const auto& V=R->Rest[I];
                const U32 Joint=U32(V.UV[0])>>8;
                if ((Joint==9 || Joint==13) && !Hidden(V,Face))
                {
                    const U32 Side=Joint==13;
                    Palm[Side]+=X.P[2];
                    ++Count[Side];
                    Tip[Side]=std::min(Tip[Side],X.P[2]);
                }
                Low=std::min(Low,X.P[2]);
                Top=std::max(Top,X.P[2]*A.Scale);
            }
            const float Floor=(Low+Ground.Lift())*A.Scale;
            if (Which!="Upright") assert(Floor>0 && Floor<1);
            if (Which=="Down" || Which=="Stretcher") assert(E.Openness<.1f);
            if (Which=="Upright") assert(Ground.Closed<.05f);
            // The crowd rig keeps the resting curl. Check both the
            // contact point and the centre of each visible hand.
            if (Which=="Sitting") for (U32 J=0;J<2;++J)
            {
                assert(Count[J]>5);
                assert((Tip[J]+Ground.Lift())*A.Scale<2);
                assert((Palm[J]/Count[J]+Ground.Lift())*A.Scale<4.6f);
            }
        }
        if (Which=="Fall") Fall=Top;
        if (Which=="Down") { Down=Top;assert(Down<45 && Fall>Down+25); }
        if (Which=="Sitting") { Sitting=Top;assert(Sitting>Down+35); }
        if (Which=="Upright") assert(Top>Sitting+25);
        if (Which=="Stretcher") assert(Top<45);
    }
}

static void CheckStance(const std::string& Root,const Collection& Table,const KoopOutfit::View& V,
    const KoopSocial::Fit& Fit)
{
    using Point=KoopLive::Position;
    const auto Distance=[](Point A,Point B) {
        const Point D{A.X-B.X,A.Y-B.Y,A.Z-B.Z};
        return std::sqrt(KoopLive::Dot(D,D));
    };
    const auto Rest=V.Transform(16).Origin;
    for (const std::string Which:{"CoatFloor","CoatCarry","BraceFloor","KneesFront","KneesBack"})
    {
        const auto File=Read(Root+Which+".kxl");
        KoopLayers::Frame Frame;
        assert(Frame.Open(File.data(),File.size()));
        const auto* Cue=Frame.Gestures.Find(0);
        assert(Cue && Cue->Legs && Cue->FittedLegs && Fit.Supports(Cue));
        const auto A=Frame.Base.At(0);
        U32 Row=0;
        const Rig* R=Table.Find(A.Model,Row);
        assert(R && Row==16);
        Closeup G;
        assert(G.Set(Row,Frame.At(0),Frame.AtFace(0),A.Id,Cue,R));
        const bool Lying=Which=="CoatFloor" || Which=="CoatCarry";
        assert(Lying ? G.Ground.Closed>.98f : G.Ground.Closed==0);
        if (Lying || Which=="BraceFloor") assert(G.Ground.Weight>.99f);
        std::vector<Point> Garment(V.Vertices(false));
        for (U32 I=0;I<Garment.size();++I) Garment[I]=V.Point(false,16,I).Point;
        Fit.Move(Cue,[&](U32 I,Point D,Point) {
            auto& P=Garment[I];
            P.X+=D.X; P.Y+=D.Y; P.Z+=D.Z;
        });
        float Low=1000;
        for (const auto& P:Garment)
        {
            G.Ground.Include(P.Z);
            Low=std::min(Low,P.Z);
        }
        // No release of the outfit, and no lift large enough to
        // separate a hand from the person pulling it up.
        assert(std::abs(G.Ground.Lift())<3);
        assert(std::abs(Low+G.Ground.Lift())<.6f);
        assert(G.Set(Row,Frame.At(0),Frame.AtFace(0),A.Id));
        assert(!G.Ground.Lift() && !G.Ground.Closed);
    }
    float Shallow=0,Deep=0;
    for (const std::string Which:{"ChildLower","ChildKneel","ChildRise",
                                  "Helper","Duck","Separate","SmallBow","DeepBow","RestKnees","LeftLower","RightLower",
                                  "LeftPickup","RightPickup","LeftBusy","RightBusy","CatchOwner"})
    {
        const auto File=Read(Root+Which+".kxl");
        KoopLayers::Frame Frame;
        assert(Frame.Open(File.data(),File.size()));
        const auto* Cue=Frame.Gestures.Find(0);
        assert(Cue && Fit.Supports(Cue));
        if (Which=="CatchOwner") { assert(!Cue->Legs && Cue->Device);continue; }
        assert(Cue->Legs && Cue->FittedLegs);
        assert(!GroundContact::Reclining(Cue));
        assert(GroundContact::Seated(*Cue)==0);
        const float Drop=Rest.Z-Cue->Head().Origin.Z;
        if (Which.rfind("Child",0)==0)
        {
            assert(!Cue->Device);
            float Foot=0;
            Fit.Move(Cue,[&](U32 I,Point D,Point) {
                if (V.Point(false,16,I).Point.Z<4) Foot=std::max(Foot,std::sqrt(KoopLive::Dot(D,D)));
            });
            std::cout<<Which<<" cm lowered "<<Drop<<", shoe movement "<<Foot<<std::endl;
            assert(Foot<.1f);
            if (Which=="ChildKneel") assert(Drop>35 && Drop<60);
            else assert(Drop>15 && Drop<32);
        }
        if (Which=="Helper" || Which=="Duck") assert(Drop>45 && Drop<70 && !Cue->Device);
        if (Which=="Separate")
        {
            // The peacemaker steps between two people with both palms
            // out. Check how far the two hands reach.
            assert(std::abs(Drop)<3 && !Cue->Device);
            U32 Row=0;
            const auto* R=Table.Find(Frame.Base.At(0).Model,Row);
            assert(R && Row==16);
            const auto G=Frame.At(0);
            auto P=R->Sample(Row,G);
            const auto Original=P;
            Cue->Apply(P.V);
            float Reach[2]{};
            U32 Count[2]{};
            for (const auto& Vtx:R->Rest)
            {
                const U32 Bone=U32(Vtx.UV[0])>>8;
                if (Bone!=9 && Bone!=13) continue;
                const U32 I=Bone==9?0:1;
                Reach[I]+=R->Skin(Vtx,Original,Row,G).P[0]-R->Skin(Vtx,P,Row,G).P[0];
                ++Count[I];
            }
            for (U32 I=0;I<2;++I) assert(Count[I]>0 && Reach[I]/Count[I]>20);
            continue;
        }
        if (Which=="SmallBow") Shallow=Drop;
        if (Which=="DeepBow") Deep=Drop;
        assert(Drop>1);
        if (!Cue->Device) continue;
        U32 Row=0;
        const auto A=Frame.Base.At(0);
        const auto G=Frame.At(0);
        const auto* R=Table.Find(A.Model,Row);
        const bool Lowering=Which=="LeftLower" || Which=="RightLower";
        assert(R && Row==16 && (Lowering || Drop>60));
        auto P=R->Sample(Row,G);
        const auto Original=P;
        Cue->Apply(P.V);
        const float Width=Frame.AtFace(0).Width*A.Scale;
        const auto Phone=Cue->Prop(false).OnCrowd(R->Waist,R->HeadZ,0,Frame.AtFace(0).Width,A.Scale);
        const auto Target=Cue->Prop(true).Centre;
        assert(Distance(Phone.Centre,Target)<.01f && std::abs(Target.Z-.6f)<.01f);
        float Gap=1e5f,FittedGap=1e5f,Floor=1e5f,FittedFloor=1e5f,Foot=0;
        const U32 Hand=Which.rfind("Left",0)==0?9:13;
        std::vector<Point> Sleeve,Legs;
        const bool Carrying=Which=="LeftBusy" || Which=="RightBusy";
        float Back=-1e5f;
        for (const auto& Vert:R->Rest)
        {
            const U32 Bone=U32(Vert.UV[0])>>8;
            if (Carrying && Bone==(Hand==9?13u:9u))
                Back=std::max(Back,R->Skin(Vert,P,Row,G).P[0]*Width);
            if (Bone!=Hand && Bone!=Hand-1 && Bone<14) continue;
            const auto X=R->Skin(Vert,P,Row,G);
            const Point World{X.P[0]*Width,X.P[1]*Width,X.P[2]*A.Scale};
            if (Bone==Hand-1 || Bone==Hand) Sleeve.push_back(World);
            else if (Bone!=16 && Bone!=19) Legs.push_back(World);
            if (Bone==Hand)
            {
                Gap=std::min(Gap,Distance(World,Target));
                Floor=std::min(Floor,X.P[2]*A.Scale);
            }
            else if (Bone==16 || Bone==19)
            {
                const auto Y=R->Skin(Vert,Original,Row,G);
                if (Y.P[2]<4)
                    Foot=std::max(Foot,Distance({X.P[0],X.P[1],X.P[2]},{Y.P[0],Y.P[1],Y.P[2]}));
            }
        }
        // Skin the sleeve as well as checking the fingertip. The latter
        // can touch the phone even with the forearm inside the knee.
        assert(!Sleeve.empty() && !Legs.empty());
        float Clearance=1e5f;
        for (const auto& Arm:Sleeve) for (const auto& Leg:Legs)
            Clearance=std::min(Clearance,Distance(Arm,Leg));
        std::cout<<Which<<" arm to leg in cm "<<Clearance<<std::endl;
        assert(Clearance>1 && Foot<.1f);
        // Forward is negative X. The occupied hand should stay in front
        // of the feet instead of swinging behind the hips with the spine.
        if (Carrying) assert(Back>-1e5f && Back<0);
        if (Lowering) continue;
        Fit.Move(Cue,[&](U32 I,Point D,Point) {
            const auto B=V.Point(false,16,I).Point;
            if (B.Z<4) Foot=std::max(Foot,std::sqrt(KoopLive::Dot(D,D)));
            if (B.Z>40)
            {
                FittedGap=std::min(FittedGap,Distance({B.X+D.X,B.Y+D.Y,B.Z+D.Z},Target));
                FittedFloor=std::min(FittedFloor,B.Z+D.Z);
            }
        });
        std::cout<<Which<<" cm to phone: "<<Gap<<" and "<<FittedGap<<", clearances "<<Floor<<", "
            <<FittedFloor<<", shoe movement "<<Foot<<std::endl;
        assert(Gap<2.5f && FittedGap<2.5f && Foot<.1f);
        assert(Floor>=0 && Floor<1.5f && FittedFloor>=0 && FittedFloor<1.5f);
    }
    assert(Deep>Shallow+8);
    std::cout<<"[PASS] Bows lower the head "<<Shallow<<" and "<<Deep<<" cm"<<std::endl;
}

static void CheckGestures(const std::string& Root)
{
    assert(!(KoopLayers::Supported(true)&KoopLayers::GestureData));
    assert(KoopLayers::Supported(true,true)&KoopLayers::GestureData);
    assert(!(KoopLayers::Supported(true)&KoopLayers::StanceData));
    assert(KoopLayers::Supported(true,true)&KoopLayers::StanceData);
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
    CheckHandset(Root,Table);
    CheckEmbrace(Table,Read(Root+"Embrace.kxl"));
    const float Contact=PalmGap(Table,Read(Root+"Greeting.kxl")),Returning=PalmGap(Table,Read(Root+"Return.kxl"));
    const float Apart=PalmGap(Table,Read(Root+"Released.kxl"),false);
    assert(Contact<3 && Apart>45 && Contact<Returning && Returning<Apart);
    std::cout<<"[PASS] Palm gap in cm "<<Contact<<" at greeting, "<<Returning<<" returning and "<<Apart<<" after release\n";
    const auto Clasp=Read(Root+"Clasp.kxl");
    const float Left=PalmGap(Table,Clasp),Right=PalmGap(Table,Clasp,true,true);
    std::cout<<"Hand clasp in cm "<<Left<<" and "<<Right<<std::endl;
    assert(Left<2.f && Right<2.f);
    Collection Detailed;
    const auto Faces=Read(Root+"Faces.kgf");
    assert(AddFaces(Table,Faces.data(),Faces.size(),Detailed));
    for (const auto* Name:{"Holding","HoldingChild","Following","Looking"})
    {
        float Gap=0.f;
        for (U32 K=0;K<16;++K)
            Gap=std::max(Gap,PalmGap(Detailed,Read(Root+Name+std::to_string(K)+".kxl")));
        std::cout<<Name<<" maximum gap in cm "<<Gap<<std::endl;
        assert(Gap<1.5f);
    }
    const auto* R=Table.Find(A.Model,Row);
    assert(R);
    const auto Base=R->Sample(Row,G);
    auto Live=Base;
    Cue->Apply(Live.V);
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
    CheckNeck(Read(Path+"Neck.knk"),V,F.Session);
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
    CheckRescue(Root,Detailed);
    CheckStance(Root,Table,V,Fit);
    // The first version carried only the arm weights. It still supports
    // an ordinary gesture, but cannot bend a fitted outfit at the knees.
    auto Legacy=Read(Path+"Legacy.kwh");
    KoopSocial::Fit Arms;
    assert(Arms.Open(Legacy.data(),Legacy.size(),V,F.Session,Curves) && Arms.Supports(Cue));
    const auto Bow=Read(Root+"DeepBow.kxl");
    KoopLayers::Frame Bending;
    assert(Bending.Open(Bow.data(),Bow.size()) && !Arms.Supports(Bending.Gestures.Find(0)));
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
    const U32 Moved=Points;
    Points=0;
    Arms.Move(Cue,Arm);
    assert(Points==Moved);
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
    for (unsigned I=0;I<120;++I)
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
    std::cout<<"[PASS] "<<Phases<<" walk, idle, run and gaze samples. Rejected 120 mismatched closeups and gestures.\n";
}
