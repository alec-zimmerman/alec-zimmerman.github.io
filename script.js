(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const nav = $('#site-nav');
  const menuButton = $('.menu-toggle');
  const category = $('#calc-category');
  const typeSelect = $('#calc-type');
  const fieldContainer = $('#calc-fields');
  const resultNode = $('#calc-result');
  const errorNode = $('#calc-error');

  $('#year').textContent = new Date().getFullYear();
  menuButton.addEventListener('click', () => {
    const open = menuButton.getAttribute('aria-expanded') !== 'true';
    menuButton.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  });
  nav.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      nav.classList.remove('is-open');
      menuButton.setAttribute('aria-expanded', 'false');
    }
  });

  const field = (key, label, value, options = {}) => ({ key, label, value, ...options });
  const catalog = {
    growth: [
      { id: 'interest', label: 'Accumulated value', fields: [field('i', 'Interest rate (i)', '0.05', {help:'Decimal rate, e.g. 0.05 = 5%'}), field('n', 'Number of periods (n)', '10'), field('P', 'Principal / payment (P)', '1000')], run: v => Financial.interest(v.i, v.n, v.P) },
      { id: 'discount', label: 'Discount growth', fields: [field('d', 'Discount rate (d)', '0.05', {help:'Decimal rate'}), field('n', 'Number of periods (n)', '10'), field('P', 'Payment amount (P)', '1000')], run: v => Financial.discount(v.d, v.n, v.P) },
      { id: 'effective', label: 'Equivalent effective rate', fields: [field('i', 'Effective interest rate (i)', '0.12', {help:'Decimal rate'}), field('n', 'Conversion periods (n)', '12')], run: v => Financial.effectiveInterest(v.i, v.n) }
    ],
    tvm: [{ id: 'tvm', label: 'Solve for N, I, PV, PMT, or FV', fields: [field('unknown', 'Value to solve for', 'FV', {type:'select', options:['N','I','PV','PMT','FV']}), field('N', 'Number of payments (N)', '10'), field('I', 'Interest rate (I)', '0.05', {help:'Decimal rate'}), field('PV', 'Present value (PV)', '1000'), field('PMT', 'Payment (PMT)', '100'), field('FV', 'Future value (FV)', '0')], run: v => Financial.solveTvm(v) }],
    annuities: [
      { id:'ordinary', label:'Ordinary annuity — present value', fields:[field('N','Payments (N)','10',{integer:true}),field('I','Interest rate (I)','0.05',{help:'Decimal rate'}),field('PMT','Payment (PMT)','100')], run:v=>Financial.annuityPv(v.N,v.I,v.PMT) },
      { id:'due', label:'Annuity due — present value', fields:[field('N','Payments (N)','10'),field('I','Interest rate (I)','0.05',{help:'Decimal rate'}),field('PMT','Payment (PMT)','100')], run:v=>Financial.annuityDuePv(v.N,v.I,v.PMT) },
      { id:'arithmetic', label:'Arithmetic increasing annuity', fields:[field('N','Payments (N)','10',{integer:true}),field('I','Interest rate (I)','0.05',{help:'Decimal rate'}),field('Q','Payment increase (Q)','10'),field('PMT','First payment','100')], run:v=>Financial.arithmeticAnnuity(v.N,v.I,v.Q,v.PMT) },
      { id:'geometric', label:'Geometric increasing annuity', fields:[field('N','Payments (N)','10'),field('I','Interest rate (I)','0.05',{help:'Decimal rate'}),field('G','Growth rate (g)','0.02',{help:'Decimal rate'}),field('PMT','First payment','100')], run:v=>Financial.geometricAnnuity(v.N,v.I,v.G,v.PMT) }
    ],
    loans: [
      { id:'balance', label:'Outstanding loan balance', fields:[field('L','Loan amount (L)','100000'),field('I','Interest rate (I)','0.005',{help:'Decimal rate'}),field('k','Time (k)','12',{integer:true}),field('Q','Payment (Q)','1000')], run:v=>Financial.loanBalance(v.L,v.I,v.k,v.Q) },
      { id:'principal', label:'Principal paid at time t', fields:[field('N','Total payments (N)','120'),field('I','Interest rate (I)','0.005',{help:'Decimal rate'}),field('t','Time (t)','12',{integer:true}),field('Q','Payment (Q)','1000')], run:v=>Financial.principalPaid(v.N,v.I,v.t,v.Q) },
      { id:'loan-interest', label:'Interest paid at time t', fields:[field('N','Total payments (N)','120'),field('I','Interest rate (I)','0.005',{help:'Decimal rate'}),field('t','Time (t)','12',{integer:true}),field('Q','Payment (Q)','1000')], run:v=>Financial.interestPaid(v.N,v.I,v.t,v.Q) }
    ],
    bonds: [
      { id:'price', label:'Bond price', fields:[field('F','Face value (F)','1000'),field('r','Coupon rate (r)','0.05',{help:'Decimal rate'}),field('I','Yield / interest rate (I)','0.06',{help:'Decimal rate'}),field('n','Number of coupons (n)','10',{integer:true}),field('C','Redemption amount (C)','1000')], run:v=>Financial.bondPrice(v.F,v.r,v.I,v.n,v.C) },
      { id:'book', label:'Bond book value', fields:[field('C','Redemption amount (C)','1000'),field('Cg','Coupon amount (Cg)','50'),field('I','Interest rate (I)','0.06',{help:'Decimal rate'}),field('n','Total coupons (n)','10',{integer:true}),field('t','Time (t)','4',{integer:true})], run:v=>Financial.bookValue(v.C,v.Cg,v.I,v.n,v.t) }
    ],
    cashflows: [{ id:'duration', label:'Macaulay duration & convexity', fields:[field('rate','Interest rate','0.05',{help:'Decimal rate'}),field('flows','Cash flows (payment, time per line)','100, 1\n100, 2\n100, 3\n100, 4\n1100, 5',{type:'textarea',help:'Enter one cash flow per line as: payment, time'})], run:v=>Financial.cashflowMeasures(v.flows,v.rate) }]
  };

  let activeDefinition;
  function renderTypes() {
    typeSelect.replaceChildren(...catalog[category.value].map(item => {
      const option = document.createElement('option'); option.value = item.id; option.textContent = item.label; return option;
    }));
    renderFields();
  }
  function renderFields() {
    activeDefinition = catalog[category.value].find(item => item.id === typeSelect.value) || catalog[category.value][0];
    const previousUnknown = fieldContainer.querySelector('[data-key="unknown"]')?.value || 'FV';
    const previousValues = Object.fromEntries([...fieldContainer.querySelectorAll('[data-key]')].map(el => [el.dataset.key, el.value]));
    fieldContainer.replaceChildren();
    activeDefinition.fields.filter(f => !(category.value === 'tvm' && f.key !== 'unknown' && f.key === previousUnknown)).forEach(f => {
      const wrap = document.createElement('div'); wrap.className = `field-wrap${f.type === 'textarea' ? ' cashflows-wrap' : ''}`;
      const label = document.createElement('label'); label.htmlFor = `calc-${f.key}`; label.textContent = f.label; wrap.append(label);
      let input;
      if (f.type === 'select') {
        input = document.createElement('select'); input.className = 'select-field';
        f.options.forEach(value => { const option = document.createElement('option'); option.value = value; option.textContent = value; input.append(option); });
      } else if (f.type === 'textarea') {
        input = document.createElement('textarea'); input.className = 'cashflow-input';
      } else {
        input = document.createElement('input'); input.type = 'number'; input.step = 'any'; input.inputMode = 'decimal'; input.className = 'calc-input';
      }
      input.id = `calc-${f.key}`; input.dataset.key = f.key; input.value = previousValues[f.key] ?? (f.key === 'unknown' ? previousUnknown : f.value); input.setAttribute('aria-label', f.label); wrap.append(input);
      if (f.help) { const help = document.createElement('div'); help.className = 'field-help'; help.textContent = f.help; wrap.append(help); }
      fieldContainer.append(wrap);
      if (f.key === 'unknown') input.addEventListener('change', renderFields);
    });
    resultNode.textContent = 'Enter your values to begin'; errorNode.textContent = '';
  }
  category.addEventListener('change', renderTypes);
  typeSelect.addEventListener('change', renderFields);
  $('#calc-form').addEventListener('submit', (event) => {
    event.preventDefault(); errorNode.textContent = '';
    try {
      const values = {};
      activeDefinition.fields.forEach(f => {
        const el = $(`#calc-fields [data-key="${f.key}"]`);
        if (el) values[f.key] = f.type === 'textarea' || f.type === 'select' ? el.value : readNumber(el.value, f.label, f.integer);
      });
      const answer = activeDefinition.run(values);
      resultNode.textContent = typeof answer === 'object' && answer !== null ? answer.text : fmt(answer);
    } catch (err) { resultNode.textContent = 'Unable to calculate'; errorNode.textContent = err.message || 'Check the values and try again.'; }
  });

  function readNumber(text, label, integer=false) {
    if (text.trim() === '') throw new Error(`${label} is required.`);
    const value = Number(text);
    if (!Number.isFinite(value)) throw new Error(`${label} must be a finite number.`);
    if (integer && !Number.isInteger(value)) throw new Error(`${label} must be a whole number.`);
    return value;
  }
  function fmt(value) {
    if (typeof value !== 'number') return String(value);
    if (!Number.isFinite(value)) return String(value);
    if (Object.is(value, -0)) value = 0;
    return value.toLocaleString('en-US',{maximumSignificantDigits:10,useGrouping:true});
  }
  function interest(i,n,P){return P*((1+i)**n)}
  function discount(d,n,P){return P*((1-d)**(-n))}
  function effectiveInterest(i,n){return (1+i)**(1/n)-1}
  function annuityPv(N,I,PMT){let total=0;for(let n=1;n<=Math.trunc(N);n++)total+=interest(I,-n,PMT);return total}
  function annuityPvOther(N,I,PMT){if(I===0)return PMT*N;return PMT*((1-(1/(1+I)**N))/I)}
  function annuityDuePv(N,I,PMT){if(I===0)return PMT*N;return (1+I)*annuityPvOther(N,I,PMT)}
  function annuityFv(N,I,PMT,PV){return interest(I,N,1)*annuityPv(N,I,PMT)+interest(I,N,PV)}
  function arithmeticAnnuity(N,I,Q,PMT){if(I===0)return PMT*N+Q*N*(N-1)/2;return annuityPvOther(N,I,PMT)+(Q/I)*(annuityPvOther(N,I,1)-(N*((1+I)**-N)))}
  function geometricAnnuity(N,I,G,PMT){const j=(I-G)/(1+G);return annuityDuePv(N,j,PMT)/(1+I)}
  function loanBalance(L,I,k,Q){return L*(1+I)**k-annuityFv(k,I,Q,0)}
  function principalPaid(N,I,t,Q){return Q*(1+I)**-(N-t+1)}
  function interestPaid(N,I,t,Q){return Q*(1-(1+I)**-(N-t+1))}
  function bondPrice(F,r,I,n,C){return annuityPv(n,I,F*r)+C*(1+I)**-n}
  function bookValue(C,Cg,I,n,t){return annuityPv(n-t,I,Cg-C*I)+C}
  function computeI(N,PV,PMT,FV){
    let high=1,low=0.000001;
    const fn=i=>PV*(1+i)**N+PMT*(((1+i)**N-1)/i)-FV;
    const fLow=fn(low),fHigh=fn(high);
    if(fLow===0)return low;if(fHigh===0)return high;
    if(fLow*fHigh>0)throw new Error('No interest-rate root was found between 0.000001 and 1. Try different values.');
    let mid=(high+low)/2;
    for(let j=0;j<100;j++){mid=(high+low)/2;const fMid=fn(mid);if(Math.abs(fMid)<1e-12)return mid;if(fn(low)*fMid<0)high=mid;else low=mid;}
    return mid;
  }
  function solveTvm(v){
    const {N,I,PV,PMT,FV,unknown:u}=v;let answer;
    if(u==='N'){
      const numerator=PMT-I*PV,denominator=PMT+I*FV;
      if(numerator/denominator<=0||1+I<=0||I===0)throw new Error('These values do not produce a valid N under the original calculator formula.');
      answer=-Math.log(numerator/denominator)/Math.log(1+I);
    } else if(u==='I') answer=computeI(N,PV,PMT,FV);
    else if(u==='PV') answer=I===0?PMT*N-FV:PMT*((1-(1/(1+I)**N))/I)-FV*(1+I)**-N;
    else if(u==='PMT') answer=I===0?(PV+FV)/N:(PV+FV*(1+I)**-N)/((1-(1+I)**-N)/I);
    else answer=annuityFv(N,I,PMT,PV);
    return {text:`${u} = ${fmt(answer)}`};
  }
  function cashflowMeasures(raw,rate){
    const flows=[];
    raw.split(/\r?\n/).forEach((line,index)=>{const text=line.trim();if(!text)return;const parts=text.split(',').map(part=>part.trim());if(parts.length!==2)throw new Error(`Line ${index+1}: use payment, time.`);flows.push([readNumber(parts[0],`Payment on line ${index+1}`),readNumber(parts[1],`Time on line ${index+1}`)]);});
    if(!flows.length)throw new Error('Enter at least one cash flow.');
    const pv=flows.map(([payment,time])=>interest(rate,-time,payment));const denominator=pv.reduce((a,b)=>a+b,0);
    if(denominator===0)throw new Error('The present value of the cash flows is zero.');
    const duration=flows.reduce((sum,flow,i)=>sum+flow[1]*pv[i],0)/denominator;
    const convex=flows.reduce((sum,[payment,time])=>sum+time*(time+1)*interest(rate,-(time+2),payment),0)/denominator;
    return {text:`Duration ${fmt(duration)} · Convexity ${fmt(convex)}`};
  }
  const Financial = {interest, discount, effectiveInterest, solveTvm, annuityPv, annuityDuePv, arithmeticAnnuity, geometricAnnuity, loanBalance, principalPaid, interestPaid, bondPrice, bookValue, cashflowMeasures};
  renderTypes();
})();
