#pragma once
#include "KoopBakseokFit.h"
#include "KoopGraniteWear.h"

namespace KoopJeongjeon
{
// A fitted bed shares one lattice. Adjacent stones meet in the bottom of
// a shallow joint. Their eroded lips, slopes, quartz and iron vary separately.
class Court : public KoopGate::Surface
{
    struct Tile
    {
        const Bed& B;
        int I,J;
        Id Seed;
        Vec Corner[4],Centre;
        double Top;
        bool Outside[4]{};

        Tile(const Bed& Plate,int Row,int Column,Id Key):B(Plate),I(Row),J(Column),Seed(Key)
        {
            Centre={};
            for (int K=0;K<4;++K)
            {
                Corner[K]=Node(K);
                Centre=KoopGate::Add(Centre,Corner[K],.25);
            }
            Outside[0]=J==0;
            Outside[1]=I+1==B.Rows;
            Outside[2]=J+1==B.Columns;
            Outside[3]=I==0;
            Top=B.High[2];
        }

        double Rand(int X,int Y,Id Salt) const
        {
            return KoopGranite::Hash(X,Y,32,Seed+Salt)-.5;
        }

        // Split an interior crossing into two three-way joints. Each of
        // the four approaching edges chooses the nearer end. The diagonal
        // between them belongs to exactly two opposing stones.
        Vec Node(int K,int Toward=-1) const
        {
            const int X=I+(K==1 || K==2),Y=J+(K>=2);
            double U=.316*Rand(X,Y,815u);
            double V=.357*Rand(X,Y,1703u)+.146*Rand(X,0,529u);
            if (Toward>=0 && X>0 && X<B.Rows && Y>0 && Y<B.Columns)
            {
                const int Slant=Rand(X,Y,1723u)>0. ? 1 : -1;
                const int Direction[]={1,Slant,-1,-Slant};
                const double Reach=.108+.126*Rand(X,Y,411u);
                U+=Direction[Toward]*Reach;
                V+=Direction[Toward]*Slant*Reach*(.81+.45*Rand(X,Y,47u));
            }
            auto At=[](double L,double H,int N,int Index,double Offset)
            {
                if (Index==0) return L;
                if (Index==N) return H;
                return L+(H-L)*(Index+Offset)/N;
            };
            return {At(B.Low[0],B.High[0],B.Rows,X,U),At(B.Low[1],B.High[1],B.Columns,Y,V),B.High[2]};
        }

        // Work in centimetres, including on the small stones left by the steps.
        // Every outside lip adjoins either the old vertical skirt or another bed.
        Vec Carve(Vec P,double Inset,double Width) const
        {
            using namespace KoopGate;
            const double Gap[]={P[1]-B.Low[1],B.High[0]-P[0],B.High[1]-P[1],P[0]-B.Low[0]};
            double BedLine=1.;
            for (int K=0;K<4;++K)
                if (Outside[K] && !B.Join[K]) BedLine=std::min(BedLine,Ease(0.,5.6,Gap[K]));
            const double Lip=Ease(0.,Width,Inset);
            const double Split=.29+.235*Rand(I,J,491u)+.005*(P[0]-Centre[0])*Rand(I,J,8251u)+
                .004*(P[1]-Centre[1])*Rand(I,J,1769u)+.21*(KoopGraniteWear::Vein(P,9.,18.,377u)-.5);
            P[2]-=BedLine*((1.-Lip)*1.36+Lip*std::clamp(Split,.03,.62));
            return P;
        }

        Vec Along(Vec Rim,double T,double Width) const
        {
            using namespace KoopGate;
            const Vec D=Delta(Centre,Rim);
            return Carve(Add(Rim,D,T),T*Length(D),Width);
        }

        Point Stone(Vec P,Vec N) const
        {
            using namespace KoopGate;
            Point V=B.Top;
            const double Colour=1.+.247*Rand(I,J,397u);
            const double Gap=Ease(.53,1.36,Top-P[2]);
            const double Grain=Rand(I,J,1847u);
            for (int K=0;K<3;++K)
            {
                V.P[K]=float(P[K]);
                V.N[K]=float(N[K]);
                V.Colour[K]=float(std::min(1.,V.Colour[K]*(Colour+(K-1)*.086*Grain)*(1.-.39*Gap)));
            }
            V.UV[0]=float(P[0]+14000.+137.*Grain);
            V.UV[1]=float(P[1]+14000.+119.*Rand(I,J,149u));
            // Use the local joint depth for damp growth. The two
            // terraces have different model heights but similar exposure.
            const float Z=V.P[2];
            V.P[2]=float(100.+P[2]-Top);
            KoopGraniteWear::Stain(V,Grain*Turn);
            V.P[2]=Z;
            V.Tags[0]*=float(.69+.24*Gap);
            V.Tags[1]*=.84f;
            return V;
        }
    };

    void Skirt(const Bed::Wall& Side,Vec A,Vec B)
    {
        const Id Start=Vertices;
        for (int K=0;K<4;++K)
        {
            Point V=Side.Paint;
            const Vec P=K&1 ? B : A;
            V.P[0]=float(P[0]);
            V.P[1]=float(P[1]);
            V.P[2]=float(K<2 ? P[2] : Side.Bottom(P));
            Place(V);
        }
        Face(Start,Start+1,Start+2);
        Face(Start+2,Start+1,Start+3);
    }

    bool High(const Tile& T)
    {
        using namespace KoopGate;
        // Two chips along each long edge. Cut from the same coordinates
        // regardless of which of the two stones is being baked.
        Vec Rim[16];
        int Count=0;
        for (int K=0;K<4;++K)
        {
            const int Next=(K+1)%4;
            const Vec A=T.Node(K,K),B=T.Node(Next,(K+2)%4);
            Rim[Count++]=A;
            if (!T.Outside[K])
            {
                auto Chip=[&](int Index)
                {
                    int X=T.I+(K==1),Y=T.J+(K==2);
                    const Id S=Id(211+101*(K%2)+Index*2819);
                    const Vec L=K<2 ? A : B,H=K<2 ? B : A;
                    const Vec D=Delta(H,L);
                    Vec P=Add(L,D,.33*Index+.14*T.Rand(X,Y,S));
                    P[1-K%2]+=std::min(3.4,.053*Length(D))*T.Rand(X,Y,S+1);
                    return P;
                };
                Rim[Count++]=Chip(K<2 ? 1 : 2);
                Rim[Count++]=Chip(K<2 ? 2 : 1);
            }
            else Skirt(T.B.Sides[K],T.Carve(A,0.,1.),T.Carve(B,0.,1.));
            if (B!=T.Node(Next,Next)) Rim[Count++]=B;
        }

        constexpr double Cuts[]={0.,.019,.045,.093,.216,.436,.703};
        constexpr int Rings=7;
        Vec Rows[Rings+1][16];
        const Vec Cap=T.Carve(T.Centre,10.,1.);
        for (int I=0;I<Count;++I)
        {
            const Vec A=Rim[I],B=Rim[(I+1)%Count];
            if (Cross(Delta(B,A),Delta(T.Centre,A))[2]<2.) return false;
            // Measure the bevel from the nearer edge. Measuring along
            // a spoke would leave a vertical lip at a sharp corner.
            const Vec D=Delta(T.Centre,A);
            auto Span=[&](Vec Other){return std::abs(Cross(Unit(Delta(Other,A)),D)[2]);};
            const double Clearance=std::min(Span(B),Span(Rim[(I+Count-1)%Count]));
            const double Width=(2.97+1.25*T.Rand(T.I,T.J,337u+I)+
                (T.Rand(T.I,T.J,77u+I)>.41 ? 2.1 : 0.))*Length(D)/Clearance;
            for (int K=0;K<Rings;++K) Rows[K][I]=T.Along(A,Cuts[K],Width);
            Rows[Rings][I]=Cap;
        }
        const Id Start=Vertices;
        for (int K=0;K<Rings;++K) for (int I=0;I<Count;++I)
        {
            const int J=(I+1)%Count;
            // Average the actual facets rather than the two longest
            // chords. Thin wedges around a chipped corner turn quickly.
            const int H=(I+Count-1)%Count;
            const Vec P=Rows[K][I];
            Vec Sum{0.,0.,1.14};
            auto Accumulate=[&](Vec A,Vec B)
            {
                Sum=Add(Sum,Unit(Cross(Delta(A,P),Delta(B,P))));
            };
            if (K)
            {
                Accumulate(Rows[K][H],Rows[K-1][I]);
                Accumulate(Rows[K-1][I],Rows[K-1][J]);
                Accumulate(Rows[K-1][J],Rows[K][J]);
            }
            Accumulate(Rows[K][J],Rows[K+1][I]);
            if (K+1<Rings)
            {
                Accumulate(Rows[K+1][I],Rows[K+1][H]);
                Accumulate(Rows[K+1][H],Rows[K][H]);
            }
            else Accumulate(Cap,Rows[K][H]);
            const Id A=Place(T.Stone(P,Unit(Sum)));
            const Id B=Start+K*Count+J;
            if (K)
            {
                Face(A-Count,A,B-Count);
                Face(A,B,B-Count);
            }
            if (K==Rings-1) Face(A,Start+Rings*Count,B);
        }
        Place(T.Stone(Cap,{0.,0.,1.}));
        return true;
    }

    void Street(const Tile& T)
    {
        using namespace KoopGate;
        // Four joint corners and a smaller table. Retain the same stone
        // identity on a conventional renderer with ten top triangles.
        Vec Outer[4];
        const Id Start=Vertices;
        for (int K=0;K<4;++K)
        {
            Outer[K]=T.Carve(T.Corner[K],0.,1.);
            const Vec Inside=T.Along(T.Corner[K],.133,2.1);
            const Vec Axis=Unit(Delta(Outer[K],Inside));
            Place(T.Stone(Outer[K],Unit(Add({0.,0.,1.},Axis,.31))));
            Place(T.Stone(Inside,{0.,0.,1.}));
        }
        for (int K=0;K<4;++K)
        {
            const int Next=(K+1)%4;
            const Id A=Start+2*K,B=Start+2*Next;
            Face(A,A+1,B);
            Face(A+1,B+1,B);
            if (T.Outside[K]) Skirt(T.B.Sides[K],Outer[K],Outer[Next]);
        }
        Face(Start+1,Start+7,Start+3);
        Face(Start+3,Start+7,Start+5);
    }

public:
    Id Upper=0,Lower=0,Stones=0,OriginalEnd=0,OriginalIndices=0;
    bool Form(const View& Source,bool Conventional)
    {
        if (Vertices || !Source.Indices || Source.Vertices>160000 || Source.Indices>480000) return false;
        for (Id I=0;I<Source.Vertices;++I)
        {
            const auto V=Source.At(I);
            if (V.UV[0]!=0.f || V.UV[1]!=0.f || V.Tags[0]!=0.f || V.Tags[1]!=0.f) return false;
            for (float X:V.P) if (!(std::abs(X)<12000.f)) return false;
        }
        std::vector<Bed> Beds;
        std::vector<bool> Taken(Source.Indices/3,false);
        if (!FindBeds(Source,Beds,Taken)) return false;
        for (const auto& B:Beds)
            if (B.High[2]>0.) ++Upper; else ++Lower;
        if (!Upper || !Lower) return false;
        FitJoints(Beds);

        std::vector<Id> Map(Source.Vertices,~Id(0));
        for (Id T=0;T<Source.Indices;T+=3) if (!Taken[T/3])
        {
            Id Row[3];
            for (Id J=0;J<3;++J)
            {
                const Id I=Source.Index(T+J);
                if (Map[I]==~Id(0)) Map[I]=Place(Source.At(I));
                Row[J]=Map[I];
            }
            Face(Row[0],Row[1],Row[2]);
        }
        OriginalEnd=Vertices;
        OriginalIndices=Indices;
        for (const auto& B:Beds)
        {
            const Id Seed=Id(std::lround((12000.+B.Low[0])*8.))*2377u+Id(std::lround((12000.+B.Low[1])*8.));
            for (int I=0;I<B.Rows;++I) for (int J=0;J<B.Columns;++J)
            {
                const Tile T(B,I,J,Seed);
                if (Conventional) Street(T);
                else if (!High(T)) return false;
                ++Stones;
            }
        }
        return true;
    }
};
}
