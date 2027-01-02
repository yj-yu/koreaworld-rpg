#pragma once
#include "KoopJamsilPanels.h"

// The lit fin ribbons in station_jamsil.py have a constant swatch on
// the leading edges and a crossed painting on the inner 31 fins per wing.
// Follow both without projecting a second atlas across the sky gaps.
namespace KoopJamsilSteel
{
struct Strip
{
    Point Paint{};
    Section P{};
    double U=0.,V=0.,Run=0.;
    bool Crossed=false;
    Edge Start() const {return {P[0],P[3]};}
    Edge Stop() const {return {P[1],P[2]};}
    bool Read(const Source& Input,Panel F)
    {
        const auto Get=[&](int I){return Input.At(F.Corner[I]);};
        if (Get(0).P[2]>Get(1).P[2]) std::rotate(F.Corner.begin(),F.Corner.begin()+2,F.Corner.end());
        for (int K=0;K<4;++K) P[K]=Position(Get(K));
        Paint=Get(0);
        const auto Axis=Delta(Mix(P[1],P[2],.5),Mix(P[0],P[3],.5));
        Run=Length(Axis);
        if (Run<1700. || Run>2200. || Axis[2]<.96*Run || Gap(P[0],P[3])<42. ||
            Gap(P[0],P[3])>94. || Gap(P[1],P[2])<42. || Gap(P[1],P[2])>94.) return false;
        U=Get(3).UV[0];V=Get(1).UV[1];
        const double Width=256.*(Paint.UV[0]-U),Height=128.*(Paint.UV[1]-V);
        Crossed=Width>4.8 && Width<5.1 && Height>29. && Height<35.;
        if (Crossed)
        {
            if (U<0. || Paint.UV[0]>1.f || V<0. || Paint.UV[1]>.75f) return false;
        }
        else if (Width!=0. || Height!=0. || std::abs(256.*U-96.)>.01 || std::abs(128.*V-112.)>.01)
            return false;
        for (int K=0;K<4;++K)
        {
            const auto A=Get(K);
            const auto N=Unit(Cross(Delta(P[(K+3)%4],P[K]),Delta(P[(K+1)%4],P[K])));
            if (A.UV[0]!=(K>=2 ? U : Paint.UV[0]) || A.UV[1]!=(K==1 || K==2 ? V : Paint.UV[1]) ||
                Dot(N,Normal(A))<.97 || Dot(N,P[K])>0. || std::memcmp(A.Colour,Paint.Colour,sizeof(A.Colour))) return false;
        }
        return true;
    }
};

struct Joint
{
    Edge Next{};
    Vec Inward{};
    bool Starts=false,Ends=false;
};

struct Lights
{
    std::vector<Strip> Strips;
    std::vector<bool> Changed;
    std::map<Edge,Joint> Mounts;
    Id Columns=0,Painted=0;
    bool Find(const Source& Input)
    {
        if (!Input.Vertices || Input.Vertices>40000 || Input.Indices>180000 || Input.Indices%3) return false;
        Changed.resize(Input.Indices/3);
        double Top=0.;
        for (Id I=0;I<Input.Vertices;++I)
        {
            const auto A=Input.At(I);
            if (A.Tags[0] || A.Tags[1]) return false;
            Top=std::max(Top,double(A.P[2]));
        }
        std::vector<Panel> Upper;
        if (!PanelsAbove(Input,.88*Top,Upper)) return false;
        for (const auto& F:Upper)
        {
            const double Rise=At(Input,F.Corner[0])[2]-At(Input,F.Corner[1])[2];
            if (std::abs(Rise)<1000.) continue; // bridge channels and warning beacons
            Strip S;
            if (!S.Read(Input,F)) return false;
            Joint& Start=Mounts[S.Start()];
            Joint& End=Mounts[S.Stop()];
            if (Start.Starts || End.Ends) return false;
            Start.Starts=End.Ends=true;
            Start.Next=S.Stop();
            Start.Inward=Add(Start.Inward,Normal(S.Paint));
            End.Inward=Add(End.Inward,Normal(S.Paint));
            Changed[F.First/3]=Changed[F.Second/3]=true;
            if (S.Crossed) ++Painted;
            Strips.push_back(S);
        }
        for (const auto& Pair:Mounts)
        {
            const Joint* Here=&Pair.second;
            if (Here->Ends) continue;
            ++Columns;
            for (int I=0;I<3;++I)
            {
                if (!Here->Starts) return false;
                const auto Next=Mounts.find(Here->Next);
                if (Next==Mounts.end()) return false;
                Here=&Next->second;
            }
            if (Here->Starts) return false;
        }
        return Columns==66 && Strips.size()==198 && Painted==186;
    }
};

class Crown : public KoopGate::Surface
{
    using Layer=std::array<Point,4>;

    void Sheet(Point A,Point B,Point C,Point D)
    {
        const auto N=Unit(Cross(Delta(Position(D),Position(B)),Delta(Position(C),Position(A))));
        const auto Write=[&](Point Q)
        {
            for (int I=0;I<3;++I) Q.N[I]=float(N[I]);
            return Place(Q);
        };
        const Id I=Write(A),J=Write(B),K=Write(C),L=Write(D);
        Face(I,J,K);
        Face(I,K,L);
    }

    void Casings(const Strip& S,const Joint& Start,const Joint& End,bool Compact)
    {
        const int Count=int(std::lround(S.Run/124.));
        const Vec A=Unit(Start.Inward),B=Unit(End.Inward);
        const auto Make=[&](double U,double V,double Inset,float Finish)
        {
            const auto P=Mix(Mix(S.P[0],S.P[3],U),Mix(S.P[1],S.P[2],U),V);
            const auto Q=Add(P,Unit(Mix(A,B,V)),Inset);
            Point L=S.Paint;
            for (int K=0;K<3;++K) L.P[K]=float(Q[K]);
            L.UV[0]=float(L.UV[0]+(S.U-L.UV[0])*U);
            L.UV[1]=float(L.UV[1]+(S.V-L.UV[1])*V);
            L.Tags[0]=Finish;
            return L;
        };
        for (int J=0;J<Count;++J)
        {
            const auto Row=[&](double Side,double Rim,double Depth,float Finish)
            {
                const double Low=(J+Rim)/Count,High=(J+1.-Rim)/Count;
                return Layer{Make(Side,Low,Depth,Finish),Make(1.-Side,Low,Depth,Finish),
                             Make(1.-Side,High,Depth,Finish),Make(Side,High,Depth,Finish)};
            };
            // A continuous metal tray. Cap only its first and last bends.
            const auto Front=Row(0.,0.,0.,1.f),Back=Row(0.,0.,1.92,1.f);
            const auto Roll=Row(.015,.006,.33,1.f);
            const auto Lip=Row(.026,.010,.36,1.f);
            const auto Seal=Row(.038,.016,.85,.5f);
            Sheet(Back[3],Back[2],Back[1],Back[0]);
            for (int K=0;K<4;++K)
            {
                const int L=(K+1)%4;
                if (K%2 || (K==0 && !J && !Start.Ends) || (K==2 && J+1==Count && !End.Starts))
                    Sheet(Front[L],Front[K],Back[K],Back[L]);
                if (Compact)
                {
                    // Collapse the three rim bands into one folded edge.
                    // Keep the casing closed and preserve every lens edge.
                    Point X=Seal[K],Y=Seal[L];
                    X.Tags[0]=Y.Tags[0]=1.f;
                    Sheet(Front[K],Front[L],Y,X);
                    continue;
                }
                Sheet(Front[K],Front[L],Roll[L],Roll[K]);
                Sheet(Roll[K],Roll[L],Lip[L],Lip[K]);
                Point X=Lip[K],Y=Lip[L];
                X.Tags[0]=Y.Tags[0]=.5f;
                Sheet(X,Y,Seal[L],Seal[K]);
            }
            // Whole groups of optics, in spare coordinates only. UV0
            // continues to sample the original glow through each bend.
            const float Across=float(std::lround(Gap(Position(Seal[0]),Position(Seal[1]))/6.));
            Layer Glass=Seal;
            for (int K=0;K<4;++K)
            {
                Glass[K].Tags[0]=2.f+(K==1 || K==2 ? Across : 0.f);
                Glass[K].Tags[1]=K<2 ? 0.f : 20.f;
            }
            Sheet(Glass[0],Glass[1],Glass[2],Glass[3]);
            ++Panes;
        }
    }
public:
    Id Panes=0,Unchanged=0;
    bool Form(const Source& Input,bool Compact=false)
    {
        *this=Crown{};
        Lights Work;
        if (!Work.Find(Input)) return false;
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
        for (const auto& S:Work.Strips)
        {
            const auto Start=Work.Mounts.find(S.Start()),End=Work.Mounts.find(S.Stop());
            if (Start==Work.Mounts.end() || End==Work.Mounts.end()) return false;
            Casings(S,Start->second,End->second,Compact);
        }
        return Panes>2800 && Panes<3500 && Vertices<240000 && Indices<(Compact ? 180000u : 360000u);
    }
};
}
