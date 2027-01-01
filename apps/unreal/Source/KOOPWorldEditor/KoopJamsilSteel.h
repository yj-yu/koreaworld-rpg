#pragma once
#include "KoopGateRelief.h"
#include <map>
#include <utility>

// Read the long edges of the four wall faces from station_jamsil.py.
// Capped beams, open channels and rails all share this construction.
// Heights, angles, taper, end joints and paint stay on the source model.
namespace KoopJamsilSteel
{
using KoopGate::Add;
using KoopGate::Cross;
using KoopGate::Delta;
using KoopGate::Dot;
using KoopGate::Id;
using KoopGate::Length;
using KoopGate::Normal;
using KoopGate::Point;
using KoopGate::Position;
using KoopGate::Unit;
using Source=KoopGeometry::View;
using Vec=KoopGate::Vec;
using Section=std::array<Vec,4>;
using Edge=std::pair<Vec,Vec>;

inline Vec At(const Source& Input,Id I){return Position(Input.At(I));}
inline Vec Mix(Vec A,Vec B,double T){return Add(A,Delta(B,A),T);}
inline double Gap(Vec A,Vec B){return Length(Delta(B,A));}

struct Panel
{
    Id First=0,Second=0;
    std::array<Id,4> Corner{};
    bool Read(const Source& Input,Id A,Id B)
    {
        First=A;Second=B;
        const auto Has=[&](Id Start,Id Index)
        {
            for (Id J=0;J<3;++J) if (Input.Index(Start+J)==Index) return true;
            return false;
        };
        Id U=0,V=0;
        for (Id J=0;J<3;++J)
        {
            if (!Has(B,Input.Index(A+J)))
            {
                for (Id K=0;K<3;++K) Corner[K]=Input.Index(A+(J+2+K)%3);
                ++U;
            }
            if (!Has(A,Input.Index(B+J))) {Corner[3]=Input.Index(B+J);++V;}
        }
        if (U!=1 || V!=1) return false;
        const auto Side=[&](Id K){return Gap(At(Input,Corner[K]),At(Input,Corner[(K+1)%4]));};
        if (Side(0)+Side(2)<Side(1)+Side(3)) std::rotate(Corner.begin(),Corner.begin()+1,Corner.end());
        return true;
    }
};

struct Member
{
    Point Paint{};
    Section NearEnd{},FarEnd{};
    Id Wall[4]{};
    double Run=0.,Width=0.;
    bool Closed=false;
    bool Check(const Source& Input,const std::vector<Panel>& Panels)
    {
        Width=1000.;
        Vec Axis{};
        for (int J=0;J<4;++J)
        {
            const int K=(J+1)%4;
            const auto Direction=Delta(FarEnd[J],NearEnd[J]);
            Axis=Add(Axis,Direction,.25);
            Width=std::min({Width,Gap(NearEnd[J],NearEnd[K]),Gap(FarEnd[J],FarEnd[K])});
        }
        Run=Length(Axis);
        if (!(Width>4. && Width<80. && Run>80. && Run<5900. && Run>10.*Width)) return false;
        Paint=Input.At(Panels[Wall[0]].Corner[0]);
        for (int J=0;J<4;++J)
        {
            const int K=(J+1)%4;
            const auto Across=Unit(Delta(NearEnd[K],NearEnd[J]));
            const auto Finish=Unit(Delta(FarEnd[K],FarEnd[J]));
            if (Gap(Delta(FarEnd[J],NearEnd[J]),Axis)>2. || Dot(Across,Finish)<.94 ||
                std::abs(Dot(Across,Unit(Axis)))>(Width<9. ? .34 : .1)) return false;
            const auto Outside=Unit(Cross(Across,Axis));
            for (const auto I:Panels[Wall[J]].Corner)
            {
                const auto V=Input.At(I);
                if (Dot(Outside,Normal(V))<.95 || std::memcmp(V.Colour,Paint.Colour,sizeof(V.Colour))) return false;
            }
        }
        return true;
    }
};

struct Tread
{
    Point Paint{};
    Section P{};
    bool Cap[2]{};
};

struct Plan
{
    std::vector<Tread> Walk;
    std::vector<Panel> Panels;
    std::vector<Member> Beams;
    std::vector<bool> Changed;
    Id Splices=0;
    bool Collect(const Source& Input)
    {
        if (!Input.Vertices || Input.Vertices>150000 || Input.Indices>480000 || Input.Indices%3) return false;
        Changed.resize(Input.Indices/3);
        double Top=0.;
        for (Id I=0;I<Input.Vertices;++I)
        {
            const auto V=Input.At(I);
            if (V.Tags[0] || V.Tags[1] || V.UV[0] || V.UV[1]) return false;
            Top=std::max(Top,double(V.P[2]));
        }
        // The first continuous horizontal ring in the upper fifth is
        // the occupied roof. The narrow girt ends can straddle its level.
        std::map<double,Id> Horizontal;
        const auto Z=[&](Id I){return At(Input,Input.Index(I))[2];};
        for (Id I=0;I<Input.Indices;I+=3)
            if (Z(I)>.8*Top && Z(I)==Z(I+1) && Z(I)==Z(I+2)) ++Horizontal[Z(I)];
        const auto Deck=std::find_if(Horizontal.begin(),Horizontal.end(),[](const auto& E){return E.second>=120;});
        if (Deck==Horizontal.end()) return false;
        std::vector<Id> Seen(Input.Vertices,Input.Indices);
        for (Id I=0;I<Input.Indices;I+=3)
        {
            if (std::min({Z(I),Z(I+1),Z(I+2)})<Deck->first-25.) continue;
            Id Partner=Input.Indices,Count=0;
            for (Id J=0;J<3;++J)
            {
                Id& Used=Seen[Input.Index(I+J)];
                if (Used!=Input.Indices)
                {
                    if (Partner!=Input.Indices && Partner!=Used) return false;
                    Partner=Used;
                    ++Count;
                }
                else Used=I;
            }
            if (!Count) continue;
            if (Count!=2) return false;
            Panel F;
            if (!F.Read(Input,Partner,I)) return false;
            Panels.push_back(F);
        }
        return !Panels.empty();
    }
    // Match the original shallow catenary by its adjoining transverse
    // edges. No assumptions about vertex order or the compass bearing.
    bool Catwalk(const Source& Input)
    {
        using Rim=std::pair<Id,int>;
        std::map<Edge,std::vector<Rim>> Seams;
        for (const auto& Face:Panels)
        {
            if (Changed[Face.First/3]) continue;
            Tread T;
            for (int J=0;J<4;++J) T.P[J]=At(Input,Face.Corner[J]);
            const auto Side=[&](int I){return Gap(T.P[I],T.P[(I+1)%4]);};
            if (std::abs(Side(0)-158.)>2. || std::abs(Side(2)-158.)>2. ||
                std::abs(Side(1)-84.)>2. || std::abs(Side(3)-84.)>2.) continue;
            T.Paint=Input.At(Face.Corner[0]);
            for (int J=0;J<4;++J)
            {
                const auto V=Input.At(Face.Corner[J]);
                const Vec U=Unit(Delta(T.P[(J+1)%4],T.P[J])),W=Unit(Delta(T.P[(J+3)%4],T.P[J]));
                if (Normal(V)[2]>-.95 || Cross(U,W)[2]<.95 || std::abs(Dot(U,W))>.025 ||
                    std::memcmp(V.Colour,T.Paint.Colour,sizeof(V.Colour))) return false;
            }
            for (int J=0;J<2;++J)
                Seams[std::minmax(T.P[2*J],T.P[2*J+1])].emplace_back(Id(Walk.size()),J);
            Walk.push_back(T);
            Changed[Face.First/3]=Changed[Face.Second/3]=true;
        }
        if (Walk.size()!=10 || Seams.size()!=11) return false;
        Id Terminals=0;
        for (const auto& Pair:Seams)
        {
            const auto& Rims=Pair.second;
            if (Rims.size()==1)
            {
                Walk[Rims[0].first].Cap[Rims[0].second]=true;
                ++Terminals;
            }
            else if (Rims.size()!=2 || Walk[Rims[0].first].P[2*Rims[0].second]!=
                     Walk[Rims[1].first].P[2*Rims[1].second+1]) return false;
        }
        return Terminals==2;
    }
    bool Find(const Source& Input)
    {
        if (!Collect(Input)) return false;
        using Link=std::pair<Id,Id>;
        std::map<Edge,Link> Next;
        std::map<Section,std::vector<Id>> Ends;
        std::map<Section,Id> Mates;
        const auto Corner=[&](Id F,Id J){return At(Input,Panels[F].Corner[J%4]);};
        for (Id I=0;I<Panels.size();++I)
        {
            const auto Span=[&](Id J){return Gap(Corner(I,J),Corner(I,J+1));};
            if (Span(0)+Span(2)>8.*(Span(1)+Span(3)))
            {
                for (Id J:{0u,2u})
                    if (!Next.emplace(Edge{Corner(I,J),Corner(I,J+1)},Link{I,J}).second) return false;
            }
            else
            {
                Section Key{Corner(I,0),Corner(I,1),Corner(I,2),Corner(I,3)};
                std::sort(Key.begin(),Key.end());
                Ends[Key].push_back(I);
            }
        }
        for (const auto& Start:Next)
        {
            if (Changed[Panels[Start.second.first].First/3]) continue;
            auto It=Next.find(Start.first);
            Member Piece;
            for (int J=0;J<4 && It!=Next.end();++J)
            {
                const Id Side=It->second.first,K=It->second.second;
                if (Changed[Panels[Side].First/3]) return false;
                Piece.NearEnd[J]=It->first.first;
                Piece.FarEnd[J]=It->first.second;
                Piece.Wall[J]=Side;
                It=Next.find(Edge{Corner(Side,K+3),Corner(Side,K+2)});
            }
            if (It==Next.end() || It->first!=Start.first) continue;
            if (!Piece.Check(Input,Panels)) return false;
            const auto Caps=[&](Section Key)
            {
                std::sort(Key.begin(),Key.end());
                ++Mates[Key];
                return Ends[Key].size();
            };
            const auto A=Caps(Piece.NearEnd),B=Caps(Piece.FarEnd);
            if (A>2 || B>2 || bool(A)!=bool(B)) return false;
            Piece.Closed=A>0;
            for (Id Side:Piece.Wall)
            {
                const auto& P=Panels[Side];
                if (Changed[P.First/3] || Changed[P.Second/3]) return false;
                Changed[P.First/3]=Changed[P.Second/3]=true;
            }
            Beams.push_back(Piece);
        }
        // Only discard a cap if the next segment has exactly the
        // same four corners and an opposite cap. Keep external ends.
        for (const auto& Pair:Mates)
        {
            const auto& Faces=Ends[Pair.first];
            if (Faces.empty()) continue;
            if (Pair.second!=Faces.size()) return false;
            if (Faces.size()!=2) continue;
            const auto& A=Panels[Faces[0]];
            const auto& B=Panels[Faces[1]];
            if (Dot(Normal(Input.At(A.Corner[0])),Normal(Input.At(B.Corner[0])))>-.94) return false;
            for (const auto* Cap:{&A,&B}) Changed[Cap->First/3]=Changed[Cap->Second/3]=true;
            ++Splices;
        }
        return Beams.size()==370 && Catwalk(Input);
    }
};

class Steel : public KoopGate::Surface
{
    static constexpr int Turn=5,Count=Turn*4;
    static constexpr double Pi=3.14159265358979323846;
    using Ring=std::array<Id,Count>;
    struct Step { double Along,Inset,Radius,Tone,Tilt; };

    Id Vertex(Point V,Vec P,Vec N,double Tone)
    {
        for (int K=0;K<3;++K)
        {
            V.P[K]=float(P[K]);
            V.N[K]=float(N[K]);
            V.Colour[K]=float(std::min(1.,V.Colour[K]*Tone));
        }
        return Place(V);
    }
    void Plate(Id A,Id B,Id C,Id D)
    {
        Face(A,B,C);
        Face(A,C,D);
    }
    Ring Profile(const Member& Beam,const Step& S)
    {
        Ring PointsAt{};
        const auto Centre=[&](int K){return Mix(Beam.NearEnd[K],Beam.FarEnd[K],S.Along/Beam.Run);};
        for (int K=0;K<4;++K)
        {
            const auto P=Centre(K),Axis=Unit(Delta(Beam.FarEnd[K],Beam.NearEnd[K]));
            const auto Left=Unit(Delta(Centre((K+3)%4),P)),Right=Unit(Delta(Centre((K+1)%4),P));
            const auto A=Unit(Cross(Axis,Left)),B=Unit(Cross(Right,Axis));
            for (int J=0;J<Turn;++J)
            {
                const double Angle=.5*Pi*J/(Turn-1),C=std::cos(Angle),H=std::sin(Angle);
                const auto Q=Add(Add(P,Left,S.Inset+S.Radius*(1.-H)),Right,S.Inset+S.Radius*(1.-C));
                const auto N=Unit(Add(Unit(Add(Add({},A,C),B,H)),Axis,S.Tilt));
                PointsAt[K*Turn+J]=Vertex(Beam.Paint,Q,N,S.Tone);
            }
        }
        return PointsAt;
    }
    void JoinEnd(const Member& Beam,const Ring& Round,bool Last)
    {
        // Meet every square end at the exact four imported corners. In
        // particular the rail joints can be skew after GLB quantisation.
        const auto& Ends=Last ? Beam.FarEnd : Beam.NearEnd;
        auto Facet=[&](Vec A,Vec B,Vec C)
        {
            if (Last) std::swap(B,C);
            const auto N=Unit(Cross(Delta(C,A),Delta(B,A)));
            const auto I=Vertex(Beam.Paint,A,N,.89);
            const auto J=Vertex(Beam.Paint,B,N,.89);
            const auto K=Vertex(Beam.Paint,C,N,.89);
            Face(I,J,K);
        };
        for (int K=0;K<4;++K)
        {
            const int Next=(K+1)%4;
            for (int J=0;J<Turn-1;++J)
            {
                const int I=K*Turn+J;
                Facet(Ends[K],Position(At(Round[I])),Position(At(Round[I+1])));
            }
            const Vec A=Position(At(Round[K*Turn+Turn-1])),B=Position(At(Round[Next*Turn]));
            Facet(Ends[K],A,B);
            Facet(Ends[K],B,Ends[Next]);
        }
    }

    // Recessed washer and hex head. The seat replaces the centre of a
    // collar face. Do not layer another plate over a closed steel box.
    void Socket(const Member& Beam,Id A,Id B,Id C,Id D)
    {
        const Vec X=Position(At(A)),Y=Position(At(B)),Z=Position(At(C)),W=Position(At(D));
        const auto Origin=Mix(Mix(X,Z,.5),Mix(Y,W,.5),.5);
        const auto U=Unit(Add(Delta(W,X),Delta(Z,Y)));
        const auto N=Unit(Cross(U,Add(Delta(Y,X),Delta(Z,W))));
        const auto V=Unit(Cross(N,U));
        const double Radius=std::clamp(.103*Beam.Width,2.1,2.65);
        using Row=std::array<Id,12>;
        auto Rim=[&](double Scale,double Depth,double Tone,double Slope,bool Hex)
        {
            Row R{};
            for (int J=0;J<12;++J)
            {
                const double Theta=-Pi-Pi*J/6.;
                const auto Radial=Add(Add({},U,std::cos(Theta)),V,std::sin(Theta));
                const double Size=Radius*Scale*(Hex && (J&1) ? .866025403784 : 1.);
                const auto P=Add(Add(Origin,Radial,Size),N,-Depth);
                R[J]=Vertex(Beam.Paint,P,Unit(Add(N,Radial,Slope)),Tone);
            }
            return R;
        };
        Row Prior=Rim(1.,0.,.96,-.24,false);
        const Id Outside[4]{A,B,C,D};
        for (int K=0;K<4;++K)
        {
            // Connect each long edge at the tangent of the circle.
            // Diagonal fans would overlap a wide flange at grazing angles.
            Face(Outside[K],Outside[(K+1)%4],Prior[3*K]);
            for (int J=3*K;J<3*K+3;++J) Face(Outside[(K+1)%4],Prior[(J+1)%12],Prior[J]);
        }
        const auto StepIn=[&](const Row& Inside)
        {
            for (int J=0;J<12;++J)
            {
                const int K=(J+1)%12;
                Plate(Prior[J],Prior[K],Inside[K],Inside[J]);
            }
            Prior=Inside;
        };
        StepIn(Rim(.82,.46,.34,-.86,false));
        StepIn(Rim(.6,.52,.19,.0,true));
        // Split normals on the two shoulders of the recessed hex head.
        Prior=Rim(.6,.52,.19,3.,true);
        StepIn(Rim(.57,.12,1.09,3.,true));
        Prior=Rim(.57,.12,1.09,.54,true);
        StepIn(Rim(.46,.02,1.12,0.,true));
        const Id Centre=Vertex(Beam.Paint,Add(Origin,N,-.02),N,1.12);
        for (int J=0;J<12;++J) Face(Prior[J],Prior[(J+1)%12],Centre);
        ++Sockets;
    }

    void Dress(const Member& Beam)
    {
        const bool Thin=Beam.Width<9.;
        const double A=Thin ? .86 : 1.42;
        const double Sleeve=A+(Thin ? 2.86 : std::clamp(Beam.Width*.26,8.,12.));
        const double Radius=Thin ? .28*Beam.Width : 1.28;
        const double Lip=Thin ? .03 : .19;
        std::array<Step,10> Stations{};
        Stations[0]={A,Lip,Radius,.92,0.};
        Stations[1]={Sleeve,Lip,Radius,1.04,Thin?.25:.51};
        Stations[2]={Sleeve+.71,Thin?.38:1.05,Radius,.76,Thin?.25:.51};
        Stations[3]={Sleeve+1.44,Thin?.38:1.05,Radius,.41,Thin?-.09:-.33};
        Stations[4]={Sleeve+2.16,Thin?.24:.58,Thin?.37*Beam.Width:1.42,.98,Thin?-.09:-.33};
        for (int J=0;J<5;++J)
        {
            Stations[9-J]=Stations[J];
            Stations[9-J].Tilt*=-1.;
            Stations[9-J].Along=Beam.Run-Stations[J].Along;
        }
        auto Prior=Profile(Beam,Stations[0]);
        JoinEnd(Beam,Prior,false);
        for (int J=1;J<10;++J)
        {
            const auto Next=Profile(Beam,Stations[J]);
            for (int I=0;I<Count;++I)
            {
                const int K=(I+1)%Count;
                if (!Thin && (J==1 || J==9) && K%Turn==0)
                    Socket(Beam,Prior[I],Next[I],Next[K],Prior[K]);
                else Plate(Prior[I],Next[I],Next[K],Prior[K]);
            }
            Prior=Next;
        }
        JoinEnd(Beam,Prior,true);
        if (Beam.Closed) ++Capped;
        else ++Channels;
        if (Thin) ++Rails;
    }
    void Grate(const Tread& T)
    {
        // Cover the source ribbon with two runs of open bar grating.
        // The guide stays continuous and only the two outer ends close.
        constexpr int Bars=22,Rows=8,Width=2*Bars+7;
        constexpr double Depth=4.8;
        const auto X=[](int I)
        {
            const int K=std::min(I,Width-I);
            const double A=K==0 ? 0. : K<=Bars+1 ? 10.+64.*(K-1)/Bars :
                           K==Bars+2 ? 74.48 : 75.54;
            return (K==I ? A : 158.-A)/158.;
        };
        const auto Rise=[](int I)
        {
            const int K=std::min(I,Width-I);
            return K<=Bars+1 ? 0. : K==Bars+2 ? .48 : .86;
        };
        const auto Y=[](int J)
        {
            return J==0 ? 0. : J==Rows+2 ? 1. : .032+.936*(J-1)/Rows;
        };
        const auto AtDeck=[&](double U,double V,double Height)
        {
            Vec P=Mix(Mix(T.P[0],T.P[1],U),Mix(T.P[3],T.P[2],U),V);
            P[2]+=Height;
            return P;
        };
        const auto Sheet=[&](Vec A,Vec B,Vec C,Vec D,double Tone)
        {
            const Vec N=Unit(Cross(Delta(C,A),Delta(D,B)));
            const auto PlaceAt=[&](Vec V){return Vertex(T.Paint,V,N,Tone);};
            const Id I=PlaceAt(A),J=PlaceAt(B),K=PlaceAt(C),L=PlaceAt(D);
            Plate(L,K,J,I);
        };
        // Split the bevel and the slot wall at the two sharp edges.
        // Share the four flat vertices around each corner of the rim.
        const auto Band=[&](const Section& Outer,const Section& Inner,double Tone)
        {
            const Vec Direction=Unit(Cross(Delta(Outer[1],Outer[0]),Delta(Inner[0],Outer[0])));
            Id A[4],B[4];
            for (int K=0;K<4;++K)
            {
                A[K]=Vertex(T.Paint,Outer[K],Direction,Tone);
                B[K]=Vertex(T.Paint,Inner[K],Direction,Tone);
            }
            for (int K=0;K<4;++K)
            {
                const int L=(K+1)%4;
                Plate(B[K],B[L],A[L],A[K]);
            }
        };
        for (int J=0;J<Rows+2;++J)
            for (int I=0;I<Width;++I)
            {
                const int Far=std::min(I,Width-1-I);
                const bool Open=Far>0 && Far<=Bars && J>0 && J<=Rows;
                Section Top{},Bottom{},Lip{},Bore{},Back{};
                for (int K=0;K<4;++K)
                {
                    const bool Right=K==1 || K==2,Last=K>1;
                    const int S=I+int(Right);
                    const double U=X(S),V=Y(J+int(Last));
                    Top[K]=AtDeck(U,V,Rise(S));
                    Bottom[K]=AtDeck(U,V,-Depth);
                    if (!Open) continue;
                    const double DU=(Right ? -1. : 1.)/158.,DV=(Last ? -1. : 1.)/84.;
                    Lip[K]=AtDeck(U+.27*DU,V+.4*DV,0.);
                    Bore[K]=AtDeck(U+.46*DU,V+.59*DV,-.19);
                    Back[K]=AtDeck(U+.46*DU,V+.59*DV,-Depth);
                }
                if (!Open)
                {
                    Sheet(Top[0],Top[1],Top[2],Top[3],Far>Bars ? 1.72 : .95);
                    Sheet(Bottom[3],Bottom[2],Bottom[1],Bottom[0],.68);
                }
                else
                {
                    Band(Top,Lip,1.46);
                    Band(Back,Bottom,.83);
                    ++Slots;
                }
                for (int K=0;K<4;++K)
                {
                    const int L=(K+1)%4;
                    if (Open)
                    {
                        Sheet(Lip[K],Lip[L],Bore[L],Bore[K],1.61);
                        Sheet(Bore[K],Bore[L],Back[L],Back[K],.61);
                    }
                    else if ((K==0 && J==0 && T.Cap[0]) || (K==2 && J==Rows+1 && T.Cap[1]) ||
                             (K==3 && I==0) || (K==1 && I+1==Width))
                        Sheet(Top[L],Top[K],Bottom[K],Bottom[L],.88);
                }
            }
    }
public:
    Id WalkStart=0,Slots=0,Capped=0,Channels=0,Rails=0,Sockets=0,Splices=0,Unchanged=0;
    bool Form(const Source& Input)
    {
        *this=Steel{};
        Plan Work;
        if (!Work.Find(Input)) return false;
        Splices=Work.Splices;
        std::vector<Id> Kept(Input.Vertices,Input.Vertices);
        for (Id I=0;I<Input.Indices;I+=3) if (!Work.Changed[I/3])
        {
            Id P[3];
            for (Id J=0;J<3;++J)
            {
                const auto K=Input.Index(I+J);
                if (Kept[K]==Input.Vertices) Kept[K]=Place(Input.At(K));
                P[J]=Kept[K];
            }
            Face(P[0],P[1],P[2]);
            ++Unchanged;
        }
        for (const auto& Beam:Work.Beams) Dress(Beam);
        WalkStart=Indices;
        for (const auto& Walk:Work.Walk) Grate(Walk);
        return Slots==3520 && Capped==220 && Channels==150 && Rails==40 && Sockets==2640 &&
               Vertices<680000 && Indices<1950000;
    }
};
}
