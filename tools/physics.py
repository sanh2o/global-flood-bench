"""Research and methodological benchmarking tool only. Not an operational flood-warning or engineering-design system. Always follow official emergency-management and hydrological agencies."""
import math,numpy as np
from numba import njit
@njit(cache=True)
def hbv(r,t,e,x,U):
    fc,beta,lp,imperv,k0,k1,k2,perc,uzl,dd,lag,base=x
    soil,upper,lower,snow,routed=fc*.5,0.,0.,0.,0.
    out=np.zeros(len(r));evap=0.
    for i in range(len(r)):
        water=r[i]
        if t[i]<=0:
            snow+=water;water=0.
        else:
            melt=min(snow,dd*t[i]/24)
            water+=melt;snow-=melt
        direct=imperv*water
        infil=water-direct
        recharge=infil*(soil/fc)**beta
        soil+=infil-recharge
        overflow=max(0.,soil-fc);soil-=overflow
        et=min(soil,e[i]*min(1.,soil/(fc*lp)))
        soil-=et;evap+=et
        upper+=recharge+direct+overflow
        per=min(upper,perc);upper-=per;lower+=per
        qfast=k0*max(0.,upper-uzl)
        upper-=qfast
        qmid=k1*upper;upper-=qmid
        qslow=k2*lower;lower-=qslow
        routed+=qfast+qmid+qslow
        release=routed*(1.-math.exp(-1./lag));routed-=release
        out[i]=release*U+base
    error=fc*.5+r.sum()-evap-(out-base).sum()/U-soil-upper-lower-snow-routed
    return out,error

@njit(cache=True)
def scs(r,t,e,x,U):
    cn,lam,imp,tc,store,base=x
    s=25400./cn-254.
    # Standard elliptical Clark time-area curve, discretized in one-hour bins.
    n=int(math.ceil(tc));kernel=np.zeros(n);prev=0.
    for j in range(n):
        u=min(1.,(j+1.)/tc)
        val=math.sqrt(2)*u**1.5 if u<=.5 else 1-math.sqrt(2)*(1-u)**1.5
        kernel[j]=val-prev;prev=val
    # Reference-flow Muskingum-Cunge. Fixed hydraulic values, one reach.
    # 7.2 km, c=2 m/s, slope .0004, unit-width flow 3 m2/s.
    K=7200/2/3600; X=.5*(1-3/(.0004*2*7200))
    den=K*(1-X)+.5
    c0=(.5-K*X)/den;c1=(.5+K*X)/den;c2=(K*(1-X)-.5)/den
    out=np.zeros(len(r));trans=np.zeros(len(r)+n)
    dry=0;acc=0.;old=0.;prev_in=0.;prev_out=0.;storage=0.
    for i in range(len(r)):
        dry=dry+1 if r[i]<.000001 else 0
        if dry>=12:acc=0.;old=0.
        acc+=r[i]
        net=max(0.,acc-lam*s)
        excess=net*net/(net+s)
        runoff=(1-imp)*(excess-old)+imp*r[i]
        old=excess
        for j in range(n):trans[i+j]+=kernel[j]*runoff
        storage+=trans[i]
        q=storage*(1.-math.exp(-1./store));storage-=q
        routed=c0*q+c1*prev_in+c2*prev_out
        prev_in=q;prev_out=routed
        out[i]=base+routed*U
    return out

@njit(cache=True)
def gr4j(p,t,e,x,U):
    x1,x2,x3,x4=x
    prod=.5*x1;route=.3*x3
    n=int(math.ceil(2*x4))
    uh=np.zeros((2,n));queue=np.zeros((2,len(p)+n))
    a=0.;b=0.
    for j in range(n):
        u=(j+1.)/x4
        sa=min(1.,u**2.5);sb=.5*u**2.5 if u<=1. else 1-.5*max(0.,2-u)**2.5
        uh[0,j]=sa-a;uh[1,j]=sb-b;a=sa;b=sb
    out=np.zeros(len(p))
    for i in range(len(p)):
        pn=max(0.,p[i]-e[i]);en=max(0.,e[i]-p[i])
        f=prod/x1;v=math.tanh(pn/x1);w=math.tanh(en/x1)
        ps=x1*(1-f*f)*v/(1+f*v)
        es=prod*(2-f)*w/(1+(1-f)*w)
        prod+=ps-es
        perc=prod*(1-(1+(4*prod/(9*x1))**4)**(-.25))
        prod-=perc
        pr=perc+pn-ps
        for j in range(n):
            queue[0,i+j]+=.9*pr*uh[0,j]
            queue[1,i+j]+=.1*pr*uh[1,j]
        exchange=x2*(route/x3)**3.5
        route=max(0.,route+queue[0,i]+exchange)
        qr=route*(1-(1+(route/x3)**4)**(-.25));route-=qr
        qd=max(0.,queue[1,i]+exchange)
        out[i]=(qr+qd)*U/24.
    return out

