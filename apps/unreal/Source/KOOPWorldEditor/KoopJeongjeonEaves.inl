// Inside KoopJeongjeon::Roof. Preserve every existing end tile and close
// the extra courses with the same local section. Use separate centres
// and mould sizes for the main hall and each wing.
struct Disc
{
    Point Paint{};
    Vec Centre{},Out{};
    double Radius=0.,Reach=0.;
    bool Used=false;
    bool Read(const View& Input,const Part& Piece)
    {
        using namespace KoopGate;
        if (Piece.Points.size()!=13 || Piece.Faces.size()!=18) return false;
        Vec Lo=Position(Input.At(Piece.Points.front())),Hi=Lo;
        for (Id Key:Piece.Points) for (int I=0;I<2;++I)
        {
            const double F=Input.At(Key).P[I];
            Lo[I]=std::min(Lo[I],F);
            Hi[I]=std::max(Hi[I],F);
        }
        const int Axis=Hi[0]-Lo[0]<Hi[1]-Lo[1] ? 0 : 1;
        bool Found=false;
        for (Id Key:Piece.Points)
        {
            auto V=Input.At(Key);
            if (std::abs(V.N[Axis])<.995) continue;
            if (Found) return false;
            Paint=V;
            Centre=Position(V);
            Out[Axis]=V.N[Axis]>0.f ? 1. : -1.;
            Found=true;
        }
        if (!Found) return false;
        int Back=0,Front=0;
        for (Id Key:Piece.Points)
        {
            const Vec DeltaP=Delta(Position(Input.At(Key)),Centre);
            const double R=std::hypot(DeltaP[1-Axis],DeltaP[2]);
            if (R==0.) continue;
            const double Z=-Dot(DeltaP,Out);
            if (std::abs(R-(Axis==0 ? 9.5 : 7.5))>1.55) return false;
            if (std::abs(Z)<1.4) ++Front;
            else if (std::abs(Z-(Axis==0 ? 8.5 : 6.5))<1.4) ++Back;
            else return false;
            Radius+=R/12.;
        }
        return Back==6 && Front==6;
    }
};
std::vector<Disc> Ends;

Id Kiln(Point V,Vec P,Vec N,double U,double T,float Tag,float Batch,double Shade)
{
    for (int K=0;K<3;++K)
    {
        V.P[K]=float(P[K]);
        V.N[K]=float(N[K]);
        V.Colour[K]*=float(Shade);
    }
    V.UV[0]=float(U);
    V.UV[1]=float(T);
    V.Tags[0]=Tag;
    V.Tags[1]=Batch;
    return Place(V);
}

void Roundel(const Disc& D,bool Street)
{
    using namespace KoopGate;
    const Vec Right=Cross(D.Out,{0.,0.,1.});
    const int N=Street ? 12 : 48;
    struct Lip {double R,Height,Angle,Tint;};
    const Lip Profile[]={
        {.53,.008,.006,1.01},{.69,-.006,.21,.95},{.762,-.032,.02,.82},
        {.81,-.008,-.69,.93},{.855,.041,-.62,1.09},{.916,.055,.11,1.17},
        {.973,.022,.84,1.14},{1.,-.076,1.51,1.},{.977,-.21,1.69,.87},
        {.896,-(D.Reach+1.35)/D.Radius,1.68,.63}};
    const float Batch=float(Discs%151);
    const Id Pole=Kiln(D.Paint,D.Centre,D.Out,0.,0.,3.f,Batch,1.);
    Id Prior=Pole;
    for (int J=0;J<10;++J)
    {
        if (Street && J!=2 && J!=5 && J!=7 && J!=9) continue;
        const auto& Rim=Profile[J];
        const Id Start=Vertices;
        for (int I=0;I<N;++I)
        {
            const double A=Turn*I/N,C=std::cos(A),S=std::sin(A);
            const Vec Radial={C*Right[0],C*Right[1],S};
            const Vec P=Add(Add(D.Centre,D.Out,D.Radius*Rim.Height),Radial,D.Radius*Rim.R);
            const Vec Nrm=Add(Add({},D.Out,std::cos(Rim.Angle)),Radial,std::sin(Rim.Angle));
            // Continue the chart outwards past the silhouette. Projecting
            // the return onto the face would mirror and stretch the grit
            // along the length of every cylinder.
            const double Chart=J<8 ? Rim.R : 1.+.86*(-Rim.Height-.076);
            Kiln(D.Paint,P,Nrm,Chart*C,-Chart*S,3.f,Batch,Rim.Tint);
        }
        for (int I=0;I<N;++I)
        {
            const int Next=(I+1)%N;
            if (Prior==Pole) Face(Pole,Start+I,Start+Next);
            else Cell(Prior+I,Prior+Next,Start+I,Start+Next,false);
        }
        Prior=Start;
    }
    ++Discs;
}

void Apron(const Disc& A,const Disc& B,bool Street)
{
    using namespace KoopGate;
    const Vec FaceOut=A.Out;
    const Vec Right=Cross(FaceOut,{0.,0.,1.});
    const Vec Low=Add(A.Centre,A.Out,-A.Reach);
    const Vec High=Add(B.Centre,B.Out,-B.Reach);
    const Vec Span=Delta(High,Low);
    const bool Flip=Dot(Right,Span)<0.;
    const int N=Street ? 6 : 24;
    const float Batch=float(Aprons%167);
    // Turn the edge back into the fascia along both lips. Keep the
    // shoulders behind the roundels. The chart is read from the outside.
    struct Rim {double V,Depth,Tint;};
    const Rim Rows[]={{-.021,-.7,.79},{.0,1.93,.91},{.095,2.75,1.17},{.167,2.58,1.},
        {.72,2.51,1.},{.84,2.28,.84},{.918,2.85,1.19},{.979,2.67,1.12},{1.,1.96,.94},{1.04,-.7,.72}};
    std::vector<Rim> Profile;
    for (int I=0;I<10;++I)
        if (!Street || I==0 || I==2 || I==7 || I==9) Profile.push_back(Rows[I]);
    auto SurfaceAt=[&](double U,const Rim& Section)
    {
        const double T=.122+.756*U,X=2.*U-1.,XX=X*X;
        const double Drop=.96-.215*std::abs(X)-.35*XX-.135*XX*XX*XX*XX;
        Vec P=Add(Add(Low,Span,T),FaceOut,Section.Depth);
        P[2]-=2.88+10.8*Drop*Section.V;
        return P;
    };
    for (int J=0;J<int(Profile.size());++J) for (int I=0;I<=N;++I)
    {
        const auto& S=Profile[J];
        const double U=double(I)/N;
        const Vec P=SurfaceAt(U,S);
        const Vec T=Delta(SurfaceAt(U+.001,S),SurfaceAt(U-.001,S));
        const Vec Up=J ? Unit(Delta(P,SurfaceAt(U,Profile[J-1]))) : Vec{};
        const Vec Down=J+1<int(Profile.size()) ? Unit(Delta(SurfaceAt(U,Profile[J+1]),P)) : Vec{};
        const auto NormalAt=Unit(Add(Unit(Cross(T,Up)),Unit(Cross(T,Down))));
        const auto Colour=Pitch::Mix(A.Paint,B.Paint,U);
        const Id K=Kiln(Colour,P,Add({},NormalAt,Flip ? -1. : 1.),Flip ? 1.-U : U,S.V,4.f,Batch,S.Tint);
        if (J && I) Cell(K-N-2,K-N-1,K-1,K,Flip);
    }
    ++Aprons;
}

bool EndTiles(const Pitch& F,bool Street)
{
    using namespace KoopGate;
    const int Width=F.Axis,Depth=1-Width;
    const double Direction=F.At(0,0).P[Depth]>F.At(0,1).P[Depth] ? 1. : -1.;
    std::vector<Disc> Source;
    for (int I=1;I<F.Count;I+=2)
    {
        const Vec Anchor=Position(F.At(I,0));
        auto It=std::find_if(Ends.begin(),Ends.end(),[&](const Disc& D)
        {
            const Vec P=Delta(D.Centre,Anchor);
            return !D.Used && D.Out[Depth]==Direction && std::abs(P[Width])<1.32 &&
                std::abs(P[2]+7.)<1.1 && std::abs(Direction*P[Depth]-(F.Wing ? 6.5 : 8.5))<1.4;
        });
        if (It==Ends.end()) return false;
        It->Used=true;
        It->Reach=Dot(It->Out,Delta(It->Centre,Anchor));
        Source.push_back(*It);
    }
    Strip Eave;
    for (int I=0;I<F.Count;++I) Eave.push_back(F.At(I,0));
    const int Step=F.Wing ? 2 : 3;
    const int Offset=F.Wing ? 0 : 1;
    Disc Last;
    for (int I=0;I<F.Runs();++I)
    {
        const double T=double(I-Offset)/Step;
        const int J=std::clamp(int(T),0,F.Bays()-1);
        Disc D=Source[J];
        if (I!=Step*J+Offset)
        {
            // Interpolate residuals relative to each original crest to
            // keep even the two outside runs on the curved eave.
            const double U=1.+2.*T;
            const Vec P=Position(F.TileAt(Eave,{U,1.,I+.5},0.,0.,false));
            const double Max=F.Bays()-1.;
            const int A=std::min(int(std::clamp(T,0.,Max)),F.Bays()-2);
            const double V=std::clamp(T-A,0.,1.);
            const auto& L=Source[A];
            const auto& R=Source[A+1];
            auto Below=[&](int H){return Delta(Source[H].Centre,Position(F.At(2*H+1,0)));};
            D.Centre=Add(Add(P,Below(A),1.-V),Below(A+1),V);
            D.Radius=(1.-V)*L.Radius+V*R.Radius;
            D.Reach=(1.-V)*L.Reach+V*R.Reach;
            D.Paint=Pitch::Mix(L.Paint,R.Paint,V);
        }
        Roundel(D,Street);
        if (I) Apron(Last,D,Street);
        Last=D;
    }
    return true;
}
