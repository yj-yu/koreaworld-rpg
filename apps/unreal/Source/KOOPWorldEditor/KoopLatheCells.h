#pragma once

#include "KoopGateRelief.h"

namespace KoopLathe
{
// A closed cross section and a straight or looping path. Each cell must
// contain two faces on opposite sides of the same diagonal. The source
// exporter can reorder faces or choose either diagonal.
class Cells
{
    using Id=KoopGate::Id;
    const Id Sides,Rows;
    const bool Loop;
    std::vector<unsigned> Cuts;
public:
    Cells(Id Around,Id Along,bool Closed=false)
        : Sides(Around),Rows(Along),Loop(Closed),Cuts(Around*(Closed ? Along : Along-1)) {}

    bool Add(const Id (&Indices)[3])
    {
        Id Left=Indices[0]%Sides,Band=Indices[0]/Sides;
        for (const Id P:Indices)
        {
            if ((P+1)%Sides==Left) Left=P%Sides;
            if (!Loop) Band=std::min(Band,P/Sides);
            else if ((P/Sides+1)%Rows==Band) Band=P/Sides;
        }
        if (Band>=Rows || (!Loop && Band+1>=Rows)) return false;
        unsigned Mask=0;
        for (const Id P:Indices)
        {
            const Id X=(P%Sides+Sides-Left)%Sides,Y=(P/Sides+Rows-Band)%Rows;
            if (P/Sides>=Rows || X>1 || Y>1) return false;
            Mask|=1u<<(2*Y+X);
        }
        unsigned& Pair=Cuts[Band*Sides+Left];
        if (Mask==7) Pair|=1;
        else if (Mask==14) Pair|=2;
        else if (Mask==11) Pair|=4;
        else if (Mask==13) Pair|=8;
        else return false;
        return true;
    }

    bool Complete() const
    {
        return std::all_of(Cuts.begin(),Cuts.end(),[](unsigned Value){return Value==3 || Value==12;});
    }
};
}
