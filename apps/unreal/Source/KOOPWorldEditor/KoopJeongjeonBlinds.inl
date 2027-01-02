// Inside KoopJeongjeon::Timber. The source stores four detached panels
// around each roll. Identify their cross sections and the actual bindings
// independently of the order of vertices and panels on export.
struct Shade
{
    Point Pigment{};
    Vec Lo{},Hi{},Mid{};
    double Width() const {return Hi[1]-Lo[1];}
    int Read(const View& Input,const Part& Piece)
    {
        using namespace KoopGate;
        const bool Loop=Piece.Points.size()==12 && Piece.Faces.size()==12;
        if (!Loop && (Piece.Points.size()!=4 || Piece.Faces.size()!=2)) return -1;
        Pigment=Input.At(Piece.Points[0]);
        Lo=Hi=Position(Pigment);
        for (auto Key:Piece.Points)
        {
            const auto P=Position(Input.At(Key));
            for (int I=0;I<3;++I)
            {
                Lo[I]=std::min(Lo[I],P[I]);
                Hi[I]=std::max(Hi[I],P[I]);
            }
        }
        Mid=Add(Lo,Delta(Hi,Lo),.5);
        // Centres and full spans in the section normal to the roll (cm).
        // Both sides of a pull have the same paint, but distinct depths.
        static constexpr double Shape[9][5]={
            {460.5,486.5,366.,15.,5.},{474.25,489.,366.,12.5,10.},
            {481.25,502.,366.,1.5,16.},{472.5,522.,366.,19.,24.},
            {466.,536.,9.,0.,10.},{483.5,510.,3.2,0.,44.},
            {478.5,442.,2.8,11.,164.},{472.86,349.,12.6,0.,28.4},{475.14,349.,12.6,0.,28.4}};
        for (int I=Loop ? 7 : 0;I<(Loop ? 9 : 7);++I)
        {
            const auto& S=Shape[I];
            if (std::abs(Mid[0]+S[0])<.98 && std::abs(Mid[2]-S[1])<1. &&
                std::abs(Width()-S[2])<1.6 && std::abs(Hi[0]-Lo[0]-S[3])<1. &&
                std::abs(Hi[2]-Lo[2]-S[4])<1.) return I;
        }
        return -1;
    }
};
std::array<std::vector<Shade>,9> Shades;

Id Fibre(const Shade& S,Vec P,Vec N,double U,double V,float Role,float Code,double Tint=1.)
{
    Point Sample=S.Pigment;
    for (int K=0;K<3;++K)
    {
        Sample.P[K]=float(P[K]);
        Sample.N[K]=float(N[K]);
        Sample.Colour[K]*=float(Tint);
    }
    Sample.UV[0]=float(U);
    Sample.UV[1]=float(V);
    Sample.Tags[0]=Role;
    Sample.Tags[1]=Code;
    return Place(Sample);
}

// Pull, bow, binding or spiral on the end face. Each centreline has its
// own plane so no frame can flip at an inflection. U closes on a full turn.
void Cord(const Shade& S,const std::vector<Vec>& Path,Vec Axis,double Width,double Depth,
          int Sides,bool Loop=false)
{
    using namespace KoopGate;
    const int Count=int(Path.size())-1;
    double Along=0.;
    Id Previous=0;
    for (int J=0;J<=Count;++J)
    {
        const Vec A=Path[J ? J-1 : Loop ? Count-1 : J];
        const Vec B=Path[J<Count ? J+1 : Loop ? 1 : J];
        const Vec Perp=Unit(Cross(Delta(B,A),Axis));
        if (J) Along+=Length(Delta(Path[J],A))*.01;
        const Id Start=Vertices;
        for (int I=0;I<=Sides;++I)
        {
            const double U=double(I)/Sides,Angle=I==Sides ? 0. : Turn*U;
            const double C=std::cos(Angle),D=std::sin(Angle);
            const auto P=Add(Add(Path[J],Axis,C*Width),Perp,D*Depth);
            const auto N=Unit(Add(Add({},Axis,C*Depth),Perp,D*Width));
            const Id K=Fibre(S,P,N,U,Along,5.f,float(Turn*.005*(Width+Depth)));
            if (J && I)
            {
                Face(Previous+I-1,K-1,Previous+I);
                Face(Previous+I,K-1,K);
            }
        }
        Previous=Start;
        if (!Loop && (J==0 || J==Count))
        {
            const auto N=Unit(J ? Delta(B,A) : Delta(A,B));
            // The cap is a separate smoothing group and uses planar UV.
            for (int I=0;I<Sides;++I)
            {
                const auto P=Position(At(Start+I));
                const auto D=Delta(P,Path[J]);
                Fibre(S,P,N,Dot(D,Axis)*.01,Dot(D,Perp)*.01,4.f,.33f);
            }
            const Id K=Vertices-Sides;
            for (int I=2;I<Sides;++I)
                Face(K,K+I-(J ? 0 : 1),K+I-(J ? 1 : 0));
        }
    }
}

bool Roll(int Bay)
{
    using namespace KoopGate;
    const auto& Front=Shades[2][Bay];
    const double L=Front.Lo[1],R=Front.Hi[1];
    const Vec Across{0.,1.,0.};
    Vec P[5],Slope[5];
    double Arc[5]{};
    for (int J=0;J<4;++J)
    {
        const auto& F=Shades[J][Bay];
        if (std::abs(F.Lo[1]-L)>1.6 || std::abs(F.Hi[1]-R)>1.6) return false;
        const Vec A={J==3 ? F.Lo[0] : F.Hi[0],0.,J==0 ? F.Hi[2] : F.Lo[2]};
        const Vec B={J==3 ? F.Hi[0] : F.Lo[0],0.,J==0 ? F.Lo[2] : F.Hi[2]};
        if (J && Length(Delta(P[J],A))>1.1) return false;
        P[J]=A;
        P[J+1]=B;
        Arc[J+1]=Arc[J]+Length(Delta(B,A));
    }
    // Shape-preserving tangents keep the brow inside the measured envelope.
    for (int J=0;J<=4;++J)
    {
        const int A=J ? J-1 : J,B=J<4 ? J : J-1;
        for (int K=0;K<3;++K)
        {
            auto D=[&](int I){return (P[I+1][K]-P[I][K])/(Arc[I+1]-Arc[I]);};
            const double U=D(A),V=D(B);
            Slope[J][K]=U*V<=0. ? 0. : 2.*U*V/(U+V);
        }
    }
    auto Sample=[&](double T,double Rise)
    {
        const int J=std::min(3,int(T));
        const double U=T-J,V=1.-U,H=Arc[J+1]-Arc[J];
        const Vec D=Delta(P[J+1],P[J]);
        const Vec Q=Add(Add(Add(P[J],D,U*U*(3.-2.*U)),Slope[J],H*V*V*U),Slope[J+1],-H*U*U*V);
        const Vec Tangent=Add(Add(Add({},D,6.*U*V),Slope[J],H*V*(1.-3.*U)),Slope[J+1],H*U*(3.*U-2.));
        return Add(Q,Unit(Cross(Tangent,Across)),Rise);
    };
    struct Rib {double T,Height,Tone,Along;};
    std::vector<Rib> ProfileRows;
    for (int J=0;J<4;++J)
    {
        const double Span=Arc[J+1]-Arc[J];
        const int Reeds=Compact ? 1 : int(std::round(Span/.96));
        const int Flutes=Compact ? 5 : 7;
        for (int I=0;I<Reeds*Flutes;++I)
        {
            const double V=double(I)/(Reeds*Flutes);
            const double Pulse=Compact ? 0. : .5-.5*std::cos(Turn*(I%Flutes)/Flutes);
            const double Tone=Compact ? 1. : .945+.095*Pulse+.083*std::sin(17.*(I/Flutes)+J*413.+L);
            ProfileRows.push_back({J+V,Pulse*.171,Tone,Arc[J]+Span*V});
        }
    }
    ProfileRows.push_back({4.,0.,1.,Arc[4]});
    const int N=Compact ? 4 : 12,Last=int(ProfileRows.size())-1;
    auto Skin=[&](int Row,double U)
    {
        const auto& RibAt=ProfileRows[Row];
        Vec Q=Sample(RibAt.T,RibAt.Height);
        Q[1]=L+U*(R-L);
        // Slight sag between the four supports at odd eighths of the bay.
        Q[2]-=.083*(1.+std::cos(4.*Turn*U))*(1.+.081*std::sin(RibAt.Along+L));
        return Q;
    };
    for (int J=0;J<=Last;++J)
    {
        const auto& Row=ProfileRows[J];
        const double Dye=std::clamp(Row.T-.5,0.,3.);
        const int Left=int(Dye),Right=std::min(3,Left+1);
        Shade F=Shades[Left][Bay];
        for (int K=0;K<3;++K)
        {
            float& C=F.Pigment.Colour[K];
            C+=float(Dye-Left)*(Shades[Right][Bay].Pigment.Colour[K]-C);
        }
        for (int I=0;I<=N;++I)
        {
            const double U=double(I)/N;
            const auto A=Delta(Skin(std::min(Last,J+1),U),Skin(std::max(0,J-1),U));
            const auto B=Delta(Skin(J,U+.001),Skin(J,U-.001));
            const Id K=Fibre(F,Skin(J,U),Unit(Cross(A,B)),Row.Along*.01,U*(R-L)*.01,4.f,float(L),Row.Tone);
            if (J && I)
            {
                Face(K-N-2,K-N-1,K-1);
                Face(K-N-1,K,K-1);
            }
        }
    }

    for (int End=0;End<2;++End)
    {
        const double Sign=End ? 1. : -1.;
        const Vec NormalSide={0.,Sign,0.};
        const Vec Centre={P[1][0]+1.,End ? R : L,.5*(P[2][2]+P[3][2])};
        auto Cap=[&](Vec Q)
        {
            return Fibre(Front,Q,NormalSide,.01*(Q[0]-Centre[0]),.01*(Q[2]-Centre[2]),4.f,float(L),.77);
        };
        const Id Start=Cap(Centre);
        for (int J=0;J<=Last;++J) Cap(Skin(J,End));
        for (int J=0;J<=Last;++J)
        {
            const Id A=Start+1+J,B=J==Last ? Start+1 : A+1;
            Face(Start,End ? B : A,End ? A : B);
        }
        if (!Compact)
        {
            std::vector<Vec> Spiral;
            for (int K=0;K<=288;++K)
            {
                const double T=double(K)/288,Angle=Turn*6.*T,Radius=1.35+7.4*T;
                Spiral.push_back(Add(Centre,{Radius*std::cos(Angle),Sign*.09,Radius*std::sin(Angle)}));
            }
            Cord(Front,Spiral,Across,.29,.48,6);
        }
    }
    // Each wide loop returns to the corresponding ochre hanger. Bend the
    // band over the real profile instead of leaving it on its old plane.
    for (int I=4*Bay;I<4*Bay+4;++I)
    {
        const auto& Hanger=Shades[4][I];
        const auto& Tie=Shades[5][I];
        if (std::abs(Hanger.Mid[1]-Tie.Mid[1])>1.5 || Tie.Lo[1]<L || Tie.Hi[1]>R) return false;
        Vec Hook=Hanger.Mid;
        Hook[2]=Hanger.Lo[2];
        Hook[0]+=7.;
        Cord(Hanger,{Hook,Add(Hook,{0.,0.,Hanger.Hi[2]-Hook[2]})},Across,Hanger.Width()*.5,8.05,Compact ? 6 : 16);
        std::vector<Vec> Band;
        const int Lengthwise=Compact ? 12 : 38;
        for (int J=0;J<=Lengthwise;++J)
        {
            auto Q=Sample(4.*J/Lengthwise,.49);
            Q[1]=Tie.Mid[1];
            Band.push_back(Q);
        }
        Cord(Tie,Band,Across,Tie.Width()*.5,.49,Compact ? 5 : 12);
        ++Bindings;
    }

    for (int I=2*Bay;I<2*Bay+2;++I)
    {
        const auto& Pull=Shades[6][I];
        if (Pull.Lo[1]<L || Pull.Hi[1]>R) return false;
        const Vec Bottom={Pull.Hi[0],Pull.Mid[1],Pull.Lo[2]};
        const Vec Top={Pull.Lo[0],Pull.Mid[1],Pull.Hi[2]};
        std::vector<Vec> Stem;
        const int Steps=Compact ? 5 : 27;
        // Keep the free end clear of the roll, then lead it over the lip.
        for (int K=0;K<=Steps;++K)
        {
            const double T=double(K)/Steps;
            auto Q=Add(Bottom,Delta(Top,Bottom),T);
            Q[0]-=1.83*std::sin(T*.5*Turn);
            Stem.push_back(Q);
        }
        Stem.push_back(Add(Top,{2.,0.,3.9}));
        auto Return=Sample(3.8,-.4);
        Return[1]=Pull.Mid[1];
        Stem.push_back(Return);
        Cord(Pull,Stem,Across,Pull.Width()*.43,1.03,Compact ? 5 : 12);
        // Close the two bows onto the stem with a short whipping. Locate
        // it between both measured depths, even after GLB quantization.
        const Vec Throat={.5*(Shades[7][I].Mid[0]+Shades[8][I].Mid[0]),Bottom[1],Bottom[2]};
        const int Wraps=Compact ? 1 : 3;
        for (int J=0;J<Wraps;++J)
        {
            const double Z=Compact ? 1.52 : .48+.97*J;
            const int Knots=Compact ? 8 : 24;
            std::vector<Vec> Turns;
            for (int K=0;K<=Knots;++K)
            {
                const double A=K==Knots ? 0. : Turn*K/Knots;
                Turns.push_back(Add(Throat,{2.2*std::cos(A),2.5*std::sin(A),Z}));
            }
            Cord(Pull,Turns,{0.,0.,1.},Compact ? 1.39 : .54,.58,Compact ? 5 : 8,true);
        }
        for (int J=7;J<=8;++J)
        {
            const auto& Ring=Shades[J][I];
            if (std::abs(std::abs(Ring.Mid[1]-Pull.Mid[1])-3.8)>1.4) return false;
            std::vector<Vec> Bow;
            const int Around=Compact ? 16 : 60;
            for (int K=0;K<=Around;++K)
            {
                const double A=K==Around ? 0. : Turn*K/Around;
                Bow.push_back(Add(Ring.Mid,{0.,(.5*Ring.Width()-1.27)*std::cos(A),
                    (.5*(Ring.Hi[2]-Ring.Lo[2])-1.27)*std::sin(A)}));
            }
            Cord(Ring,Bow,{1.,0.,0.},1.26,1.29,Compact ? 5 : 12,true);
            ++Loops;
        }
    }
    ++Blinds;
    return true;
}

bool AssembleBlinds()
{
    for (int J=0;J<9;++J)
    {
        auto& Group=Shades[J];
        if (Group.size()!=(J<4 ? 19u : J<6 ? 76u : 38u)) return false;
        std::sort(Group.begin(),Group.end(),[](const Shade& A,const Shade& B){return A.Mid[1]<B.Mid[1];});
    }
    for (int J=0;J<19;++J) if (!Roll(J)) return false;
    return true;
}
