const $=s=>document.querySelector(s), money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n), today=()=>new Date().toLocaleDateString('en-CA'), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=()=>{let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};let db={members:[],payments:[],attendance:[],expenses:[],trainers:[],equipment:[],enquiries:[]};let page='Overview',query='',filter='All';const pages = [
    'Overview',
    'Members',
    'Payments',
    'Reports',
    'Notifications',
    'Settings'
];const save=()=>cloudSave();const id=()=>crypto.randomUUID();const days = m => Math.round(
    (Date.parse(m.end) - Date.parse(date())) / 86400000
);

const status = m => {
    if (days(m) <= 0) return 'Expired';
    if (m.frozen) return 'Frozen';
    if (days(m) <= 2) return 'Expiring';
    return 'Active';
};
const sum=a=>a.reduce((s,x)=>s+Number(x.amount||0),0);const month=()=>date().slice(0,7);const member=i=>db.members.find(m=>m.id===i);const pill=m=>`<span class="pill ${status(m)}">${status(m)}</span>`;const pageHeader=(t,s,b='')=>`<div class="top"><div><h1>${t}</h1><p>${s}</p></div>${b}</div>`;const btn=(t,a)=>`<button class="primary" onclick="${a}">${t}</button>`;const table=(heads,rows)=>`<div class="tablewrap"><table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.join(''):`<tr><td colspan="${heads.length}" class="empty">No records yet. Add your first record to get started.</td></tr>`}</tbody></table></div>`;const card=(t,v,s)=>`<div class="card"><small>${t}</small><strong>${v}</strong><em>${s}</em></div>`;

function go(p) {
    page = p;
    query = '';
    filter = 'All';

    document.getElementById('sidebar').classList.remove('open');

    render();
}

function render(){ $('#crumb').textContent=page;$('#nav').innerHTML=pages.map(p=>`<button class="${p===page?'active':''}" onclick="go('${p}')">${p}</button>`).join('');let a=$('#app');if(page==='Overview'||page==='Reports'){let rev=sum(db.payments.filter(x=>x.date.startsWith(month()))),exp=sum(db.expenses.filter(x=>x.date.startsWith(month()))),soon=db.members.filter(m=>status(m)==='Expiring');let months=Array.from({length:6},(_,i)=>{let d=new Date();d.setDate(1);d.setMonth(d.getMonth()-5+i);let k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');return {label:d.toLocaleString('en',{month:'short'}),v:sum(db.payments.filter(x=>x.date.startsWith(k)))}});let max=Math.max(1,...months.map(x=>x.v));a.innerHTML=pageHeader(page==='Overview'?'Gym overview':'Financial reports','Your business at a glance.',btn('+ Add member',"editMember()"))+`<div class="stats">${card('Total members',db.members.length,'All registered members')}${card('Active memberships',db.members.filter(m=>['Active','Expiring'].includes(status(m))).length,'Valid memberships')}${card('Expired memberships',db.members.filter(m=>status(m)==='Expired').length,'Renewal required')}${card('Expiring soon',soon.length,'Within 7 days')}${card('Monthly revenue',money(rev),'Payments received')}${card('Monthly expenses',money(exp),'Recorded expenses')}${card('Net cash flow',money(rev-exp),'Revenue less expenses')}${card('Today’s check-ins',db.attendance.filter(x=>x.date===date()).length,'Attendance records')}</div><div class="panels"><div class="panel"><h2>Revenue trend</h2><p>Last six months</p><div class="bars">${months.map(x=>`<div class="barcol"><span>${money(x.v)}</span><div class="bar" style="height:${x.v/max*75}%"></div>${x.label}</div>`).join('')}</div></div><div class="panel"><h2>Renewal watchlist</h2>${soon.length?soon.map(m=>`<div class="line"><span>${esc(m.name)}</span><span>${days(m)} days left</span></div>`).join(''):'<p>No upcoming expiries.</p>'}</div></div><div class="panel"><h2>Recent members</h2>${memberTable(db.members.slice(-5).reverse())}</div>`;return}if(['Members','Memberships'].includes(page)){a.innerHTML=pageHeader(page,'Manage member records and subscription dates.',btn('+ Add member','editMember()'))+`<div class="panel"><div class="toolbar"><input id="search" placeholder="Search name or phone" value="${esc(query)}"><select id="filter">${['All','Active','Expiring','Expired','Frozen'].map(x=>`<option ${filter===x?'selected':''}>${x}</option>`).join('')}</select></div><div id="results"></div></div>`;const update=()=>{$('#results').innerHTML=memberTable(db.members.filter(m=>(m.name+' '+m.phone).toLowerCase().includes(query.toLowerCase())&&(filter==='All'||status(m)===filter)))};$('#search').oninput=e=>{query=e.target.value;update()};$('#filter').onchange=e=>{filter=e.target.value;update()};update();return}if(page==='Notifications'){a.innerHTML=pageHeader('Notifications','Live renewal and maintenance alerts')+`<div class="panel">${table(['Member','Status','Action'],db.members.filter(m=>['Expired','Expiring'].includes(status(m))).map(m=>`<tr><td>${esc(m.name)}</td><td>${pill(m)}</td><td><a target="_blank" rel="noopener" href="https://wa.me/91${encodeURIComponent(m.phone)}?text=${encodeURIComponent('Hello '+m.name+', your gym membership expiry date is '+m.end+'. Please contact us to renew.')}">WhatsApp reminder</a></td></tr>`))}</div>`;return}if(page==='Settings'){a.innerHTML=pageHeader('Settings','Cloud data and backup')+`<div class="panel"><h2>Data management</h2><p>Records are stored in Firebase. Export regularly.</p>${btn('Export backup','backup()')} <input type="file" id="restore" accept=".json"></div>`;$('#restore').onchange=async e=>{try{let x=JSON.parse(await e.target.files[0].text());if(!Object.keys(db).every(k=>Array.isArray(x[k])))throw Error();if(confirm('Replace all cloud records?')){db=x;save()}}catch{alert('Invalid backup')}};return}let k=page.toLowerCase(),cfg=config[k];a.innerHTML=pageHeader(page,cfg.desc,btn('+ Add record',`editRecord('${k}')`))+`<div class="panel">${table([...cfg.cols,'Actions'],db[k].map(x=>`<tr>${cfg.keys.map(y=>`<td>${esc(y==='memberId'?member(x[y])?.name||'Unknown':y==='amount'?money(x[y]):x[y])}</td>`).join('')}<td><button class="ghost" onclick="editRecord('${k}','${x.id}')">Edit</button> <button class="ghost danger" onclick="removeRecord('${k}','${x.id}')">Delete</button></td></tr>`))}</div>`}
function memberTable(ms){return table(['Member','Plan','Expiry','Status','Actions'],ms.map(m=>`<tr><td><b>${esc(m.name)}</b><small>${esc(m.phone)}</small></td><td>${esc(m.plan)}</td><td>${esc(m.end)}</td><td>${pill(m)}</td><td><button class="ghost" onclick="editMember('${m.id}')">Edit / Renew</button> <button class="ghost" onclick="freeze('${m.id}')">${m.frozen?'Unfreeze':'Freeze'}</button> <button class="ghost danger" onclick="removeRecord('members','${m.id}')">Delete</button></td></tr>`))}function freeze(i){let m=member(i);m.frozen=!m.frozen;save()}function removeRecord(k,i){if(k==='members'&&['payments','attendance'].some(t=>db[t].some(x=>x.memberId===i))){alert('Member has linked records. Remove those records first.');return}if(confirm('Delete this record?')){db[k]=db[k].filter(x=>x.id!==i);save()}}const field=(name,label,type='text',value='',opts=[])=>`<label>${label}${type==='select'?`<select name="${name}" required>${opts.map(o=>`<option value="${esc(o.value??o)}" ${(o.value??o)===value?'selected':''}>${esc(o.label??o)}</option>`).join('')}</select>`:`<input name="${name}" type="${type}" value="${esc(value)}" ${type==='number'?'min="0" step="0.01"':''} required>`}</label>`;function modal(title,html,fn){$('#modalTitle').textContent=title;$('#fields').innerHTML=html;$('#form').onsubmit=e=>{e.preventDefault();let x=Object.fromEntries(new FormData(e.target));if(fn(x)!==false){$('#modal').close();save()}};$('#modal').showModal()}function editMember(i){let m=member(i)||{};modal(i?'Edit / renew membership':'New member',field('name','Full name','text',m.name)+field('phone','Phone','tel',m.phone)+field('plan','Plan','select',m.plan||'Monthly',['Monthly','Quarterly','Half-yearly','Annual','Custom'])+field('start','Start date','date',m.start||date())+field('end','Expiry date','date',m.end||date()),x=>{if(x.end<x.start){alert('Expiry must be on or after start date');return false}if(!/^\d{10}$/.test(x.phone)){alert('Enter a 10-digit phone number');return false}if(i)Object.assign(m,x);else db.members.push({...x,id:id(),frozen:false})})}
const config={attendance:{desc:'Record member check-ins.',cols:['Member','Date'],keys:['memberId','date']},payments:{desc:'Track received membership fees.',cols:['Member','Amount','Method','Date'],keys:['memberId','amount','method','date']},expenses:{desc:'Track operating costs.',cols:['Description','Amount','Date'],keys:['name','amount','date']},trainers:{desc:'Manage your team.',cols:['Name','Phone','Salary'],keys:['name','phone','amount']},equipment:{desc:'Track gym equipment.',cols:['Name','Condition','Service date'],keys:['name','condition','date']},enquiries:{desc:'Manage prospective members.',cols:['Name','Phone','Follow-up date'],keys:['name','phone','date']}};function editRecord(k,i){let r=db[k].find(x=>x.id===i)||{};if(config[k].keys.includes('memberId')&&!db.members.length){alert('Add a member first');return}let html=config[k].keys.map(y=>y==='memberId'?field(y,'Member','select',r[y]||db.members[0]?.id,db.members.map(m=>({value:m.id,label:m.name}))):y==='method'?field(y,'Payment method','select',r[y]||'UPI',['UPI','Cash','Card','Bank']):y==='condition'?field(y,'Condition','select',r[y]||'Working',['Working','Needs repair','Out of service']):field(y,y==='amount'?'Amount (INR)':y==='date'?'Date':y==='name'?'Name / description':'Phone',y==='amount'?'number':y==='date'?'date':y==='phone'?'tel':'text',r[y]??(y==='date'?date():''))).join('');modal('Record details',html,x=>{if(k==='attendance'&&(!member(x.memberId)||['Expired','Frozen'].includes(status(member(x.memberId)))||member(x.memberId).start>x.date||member(x.memberId).end<x.date)){alert('Membership is not valid for entry');return false}if(i)Object.assign(r,x);else db[k].push({...x,id:id()})})}function backup(){let u=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));let a=document.createElement('a');a.href=u;a.download='gymos-backup.json';a.click();URL.revokeObjectURL(u)}$('#close').onclick=()=>$('#modal').close();$('#menu').onclick=()=>$('#sidebar').classList.toggle('open');render();

/* =====================================================
   GYM OS 3.0 — MEMBERSHIP & PAYMENT AUTOMATION
   ===================================================== */

// MEMBERSHIP SETTINGS

const MEMBERSHIP_DURATION = 30;
const EXPIRY_WARNING_DAYS = 2;
function getOwnerQR(){return ownerProfile.qrImage||"";}

function addMembershipDays(start, count = 30) {
    const d = new Date(start + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + count);
    return d.toISOString().slice(0, 10);
}

function paymentPaid(p) {
    // Old payment records were recorded as received.
    return p.paymentStatus !== "Unpaid";
}

function currentPayment(m) {
    return db.payments.find(p =>
        p.memberId === m.id &&
        p.cycleStart === m.start
    );
}

function createPendingPayment(m) {

    if (currentPayment(m)) return;

    db.payments.push({
        id: id(),
        memberId: m.id,
        cycleStart: m.start,
        cycleEnd: m.end,
        dueAmount: Number(m.fee),
        amount: 0,
        method: "Pending",
        date: date(),
        paidAt: "",
        paymentStatus: "Unpaid"
    });
}


/* =====================================================
   MEMBER REGISTRATION
   ===================================================== */

editMember = function(i) {

    const m = member(i);

    modal(
        m ? "Edit member" : "Register new member",

        field(
            "name",
            "Full name",
            "text",
            m?.name || ""
        ) +

        field(
            "phone",
            "Mobile number",
            "tel",
            m?.phone || ""
        ) +

        field(
            "fee",
            "Monthly membership fee (₹)",
            "number",
            m?.fee ?? ""
        ) +

        `<div class="membership-info">
            <div>
                <span>Joining date</span>
                <strong>${esc(m?.start || date())}</strong>
            </div>
            <div>
                <span>Membership duration</span>
                <strong>30 days</strong>
            </div>
            <div>
                <span>Expiry date</span>
                <strong>${
                    esc(m?.end || addMembershipDays(date()))
                }</strong>
            </div>
        </div>`,

        x => {

            x.name = x.name.trim();
            x.phone = x.phone.trim();

            if (!x.name) {
                alert("Enter member name");
                return false;
            }

            if (!/^[0-9]{10}$/.test(x.phone)) {
                alert("Enter a valid 10-digit mobile number");
                return false;
            }

            const fee = Number(x.fee);

            if (!Number.isFinite(fee) || fee <= 0) {
                alert("Enter a valid membership fee");
                return false;
            }

            if (m) {

                m.name = x.name;
                m.phone = x.phone;
                m.fee = fee;

                const p = currentPayment(m);

                if (p && !paymentPaid(p)) {
                    p.dueAmount = fee;
                }

            } else {

                const newMember = {
                    id: id(),
                    name: x.name,
                    phone: x.phone,
                    fee: fee,
                    plan: "Monthly",
                    start: date(),
                    end: addMembershipDays(date()),
                    frozen: false
                };

                db.members.push(newMember);

                createPendingPayment(newMember);
            }

            return true;
        }
    );
};


/* =====================================================
   MEMBERSHIP RENEWAL
   ===================================================== */

function renewMembership(memberId) {

    const m = member(memberId);

    if (!m) return;

    const pending = currentPayment(m);

    if (pending && !paymentPaid(pending)) {
        alert("Please clear the current membership payment first.");
        return;
    }

    modal(
        "Renew membership",

        `<div class="membership-info">
            <strong>${esc(m.name)}</strong>
            <p>Renew membership for another 30 days.</p>
        </div>` +

        field(
            "fee",
            "Renewal fee (₹)",
            "number",
            m.fee ?? ""
        ),

        x => {

            const fee = Number(x.fee);

            if (!Number.isFinite(fee) || fee <= 0) {
                alert("Enter a valid renewal fee");
                return false;
            }

            const start = m.end > date()
                ? m.end
                : date();

            m.start = start;
            m.end = addMembershipDays(start);
            m.fee = fee;
            m.frozen = false;

            createPendingPayment(m);

            return true;
        }
    );
}


/* =====================================================
   EXISTING MEMBER PAYMENT SETUP
   ===================================================== */

function setupMemberPayment(memberId) {

    const m = member(memberId);

    if (!m || currentPayment(m)) return;

    modal(
        "Set up membership payment",

        `<p>${esc(m.name)}</p>
         <p>Use this only if the current membership fee
         has not already been recorded.</p>` +

        field(
            "fee",
            "Membership fee (₹)",
            "number",
            m.fee ?? ""
        ),

        x => {

            const fee = Number(x.fee);

            if (!Number.isFinite(fee) || fee <= 0) {
                alert("Enter a valid fee");
                return false;
            }

            m.fee = fee;
            createPendingPayment(m);

            return true;
        }
    );
}


/* =====================================================
   MEMBER TABLE
   ===================================================== */

memberTable = function(ms) {

    return table(

        [
            "Member",
            "Joining",
            "Expiry",
            "Remaining",
            "Status",
            "Payment",
            "Actions"
        ],

        ms.map(m => {

            const p = currentPayment(m);

            const paymentLabel = !p
                ? "Not linked"
                : paymentPaid(p)
                    ? "Paid"
                    : "Unpaid";

            return `
                <tr>

                    <td>
                        <b>${esc(m.name)}</b>
                        <small>${esc(m.phone)}</small>
                    </td>

                    <td>${esc(m.start)}</td>

                    <td>${esc(m.end)}</td>

                    <td>
                        ${Math.max(0, days(m))} days
                    </td>

                    <td>${pill(m)}</td>

                    <td>
                        <span class="payment-badge ${
                            paymentLabel === "Paid"
                            ? "paid"
                            : "unpaid"
                        }">
                            ${paymentLabel}
                        </span>
                    </td>

                    <td>

                        <button class="ghost"
                            onclick="editMember('${m.id}')">
                            Edit
                        </button>

                        <button class="ghost"
                            onclick="renewMembership('${m.id}')">
                            Renew
                        </button>

                        <button class="ghost"
                            onclick="freeze('${m.id}')">
                            ${m.frozen ? "Unfreeze" : "Freeze"}
                        </button>

                        <button class="ghost danger"
                            onclick="removeRecord('members','${m.id}')">
                            Delete
                        </button>

                    </td>

                </tr>
            `;
        })
    );
};


/* =====================================================
   CASH PAYMENT
   ===================================================== */

function confirmCashPayment(paymentId) {

    const p = db.payments.find(x => x.id === paymentId);

    if (!p || paymentPaid(p)) return;

    const m = member(p.memberId);

    if (!confirm(
        `Confirm cash payment of ${money(p.dueAmount)} ` +
        `from ${m?.name || "member"}?`
    )) return;

    p.amount = Number(p.dueAmount);
    p.paymentStatus = "Paid";
    p.method = "Cash";
    p.date = date();
    p.paidAt = new Date().toISOString();

    save();
}


/* =====================================================
   STATIC UPI QR PAYMENT
   ===================================================== */

function openUPIPayment(paymentId) {
 if(!getOwnerQR()){alert("Upload your UPI QR in Settings first.");go("Settings");return;}

    const p = db.payments.find(x => x.id === paymentId);

    if (!p || paymentPaid(p)) return;

    const m = member(p.memberId);

    modal(
        "UPI payment",

        `
        <div class="upi-payment">

            <h2>${esc(m?.name || "Member")}</h2>

            <p>Monthly membership fee</p>

            <div class="upi-amount">
                ${money(p.dueAmount)}
            </div>

            <div class="upi-qr-box">

                <img
                    src="${esc(getOwnerQR())}"
                    alt="Gym UPI payment QR"
                    onerror="
                        this.hidden=true;
                        this.nextElementSibling.hidden=false;
                    "
                >

                <p hidden>
                    UPI QR image not found.
                    Add upi-qr.png inside public folder.
                </p>

            </div>

            <h3>Scan & Pay</h3>

            <p>
                Google Pay · PhonePe · Paytm · BHIM
            </p>

            <div class="upi-warning">
                Confirm only after checking that the
                money has been received in your UPI app.
            </div>

        </div>
        ` +

        field(
            "reference",
            "UPI transaction / reference number",
            "text",
            ""
        ) +

        `<label class="payment-confirmation">
            <input
                type="checkbox"
                name="verified"
                value="yes"
                required
            >
            I have verified the payment received.
        </label>`,

        x => {

            if (x.verified !== "yes") {
                alert("Verify the payment first");
                return false;
            }

            const reference = x.reference.trim();

            if (!reference) {
                alert("Enter the transaction reference");
                return false;
            }

            if (db.payments.some(q =>
                q.id !== p.id &&
                q.reference === reference
            )) {
                alert("This transaction is already recorded");
                return false;
            }

            if (paymentPaid(p)) {
                alert("Payment already confirmed");
                return false;
            }

            p.amount = Number(p.dueAmount);
            p.paymentStatus = "Paid";
            p.method = "UPI";
            p.reference = reference;
            p.date = date();
            p.paidAt = new Date().toISOString();

            return true;
        }
    );
}


/* =====================================================
   PAYMENT MANAGEMENT PAGE
   ===================================================== */

let paymentFilter = "All";

function changePaymentFilter(value) {
    paymentFilter = value;
    renderPayments();
}

function renderPayments() {

    const paid = db.payments.filter(paymentPaid);

    const unpaid = db.payments.filter(
        p => !paymentPaid(p)
    );

    const collected = sum(paid);

    const pending = unpaid.reduce(
        (total, p) => total + Number(p.dueAmount || 0),
        0
    );

    const cash = sum(
        paid.filter(p => p.method === "Cash")
    );

    const upi = sum(
        paid.filter(p => p.method === "UPI")
    );

    const rows = db.payments
        .filter(p =>
            paymentFilter === "All" ||
            (paymentFilter === "Paid" && paymentPaid(p)) ||
            (paymentFilter === "Unpaid" && !paymentPaid(p))
        )
        .slice()
        .reverse()
        .map(p => {

            const m = member(p.memberId);
            const isPaid = paymentPaid(p);

            return `
                <tr>

                    <td>
                        <b>${esc(m?.name || "Unknown")}</b>
                        <small>${esc(m?.phone || "")}</small>
                    </td>

                    <td>
                        ${money(p.dueAmount ?? p.amount)}
                    </td>

                    <td>
                        ${esc(p.cycleStart || p.date)}
                    </td>

                    <td>
                        <span class="payment-badge ${
                            isPaid ? "paid" : "unpaid"
                        }">
                            ${isPaid ? "Paid" : "Unpaid"}
                        </span>
                    </td>

                    <td>${esc(p.method)}</td>

                    <td>

                        ${isPaid ? `

                            <span class="paid-text">
                                ✓ Confirmed
                            </span>

                        ` : `

                            <button class="ghost"
                                onclick="confirmCashPayment('${p.id}')">
                                Cash ✓
                            </button>

                            <button class="primary"
                                onclick="openUPIPayment('${p.id}')">
                                Pay via UPI
                            </button>

                        `}

                    </td>

                </tr>
            `;
        });

    const unlinked = db.members.filter(m =>
        !currentPayment(m)
    );

    $("#app").innerHTML =

        pageHeader(
            "Payments",
            "Manage membership fees and payment records."
        ) +

        `<div class="stats">

            ${card(
                "Total collected",
                money(collected),
                "All confirmed payments"
            )}

            ${card(
                "Pending fees",
                money(pending),
                "Outstanding payments"
            )}

            ${card(
                "Cash received",
                money(cash),
                "Confirmed cash payments"
            )}

            ${card(
                "UPI received",
                money(upi),
                "Confirmed UPI payments"
            )}

        </div>

        <div class="panel payment-panel">

            <div class="toolbar">

                ${["All", "Paid", "Unpaid"].map(f => `
                    <button
                        class="${
                            paymentFilter === f
                            ? "primary"
                            : "ghost"
                        }"
                        onclick="changePaymentFilter('${f}')">
                        ${f}
                    </button>
                `).join("")}

            </div>

            ${table(
                [
                    "Member",
                    "Fee",
                    "Membership date",
                    "Status",
                    "Method",
                    "Action"
                ],
                rows
            )}

        </div>

        ${unlinked.length ? `

            <div class="panel payment-panel">

                <h2>Existing members — payment setup</h2>

                <p>
                    Previous records are preserved.
                    Set up fees only where payment is outstanding.
                </p>

                ${unlinked.map(m => `
                    <div class="line">

                        <div>
                            <b>${esc(m.name)}</b>
                            <small class="member-mobile">
                                ${esc(m.phone)}
                            </small>
                        </div>

                        <button class="ghost"
                            onclick="setupMemberPayment('${m.id}')">
                            Set up payment
                        </button>

                    </div>
                `).join("")}

            </div>

        ` : ""}
        `;
}


/* =====================================================
   AUTOMATIC FINANCIAL REPORTS
   ===================================================== */

let reportMonth = month();

function changeReportMonth(value) {
    reportMonth = value || month();
    renderFinancialReports();
}

function renderFinancialReports() {

    const paid = db.payments.filter(paymentPaid);

    const monthlyPayments = paid.filter(
        p => p.date?.startsWith(reportMonth)
    );

    const monthlyExpenses = db.expenses.filter(
        e => e.date?.startsWith(reportMonth)
    );

    const revenue = sum(monthlyPayments);
    const expenses = sum(monthlyExpenses);

    const cash = sum(
        monthlyPayments.filter(p => p.method === "Cash")
    );

    const upi = sum(
        monthlyPayments.filter(p => p.method === "UPI")
    );

    const other = revenue - cash - upi;

    const pending = db.payments
        .filter(p => !paymentPaid(p))
        .reduce(
            (s, p) => s + Number(p.dueAmount || 0),
            0
        );

    const net = revenue - expenses;

    const months = Array.from({ length: 6 }, (_, i) => {

        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - 5 + i);

        const key = d.getFullYear() + "-" +
            String(d.getMonth() + 1).padStart(2, "0");

        return {
            label: d.toLocaleString("en", {
                month: "short"
            }),
            revenue: sum(
                paid.filter(p => p.date?.startsWith(key))
            ),
            expenses: sum(
                db.expenses.filter(e => e.date?.startsWith(key))
            )
        };
    });

    const max = Math.max(
        1,
        ...months.map(m => m.revenue),
        ...months.map(m => m.expenses)
    );

    $("#app").innerHTML =

        pageHeader(
            "Financial reports",
            "Live revenue, expenses and membership collections."
        ) +

        `<div class="toolbar">

            <input
                type="month"
                value="${esc(reportMonth)}"
                onchange="changeReportMonth(this.value)"
            >

        </div>

        <div class="stats">

            ${card(
                "Total revenue",
                money(revenue),
                "Selected month"
            )}

            ${card(
                "Cash received",
                money(cash),
                "Cash collections"
            )}

            ${card(
                "UPI received",
                money(upi),
                "UPI collections"
            )}

            ${card(
                "Other payments",
                money(other),
                "Card / bank collections"
            )}

            ${card(
                "Pending fees",
                money(pending),
                "All outstanding fees"
            )}

            ${card(
                "Total expenses",
                money(expenses),
                "Selected month"
            )}

            ${card(
                "Net cash flow",
                money(net),
                "Revenue minus expenses"
            )}

            ${card(
                "Paid transactions",
                monthlyPayments.length,
                "Selected month"
            )}

        </div>

        <div class="panel payment-panel">

            <h2>Revenue & Expenses</h2>

            <p>Last six months</p>

            <div class="report-legend">
                <span>● Revenue</span>
                <span>● Expenses</span>
            </div>

            <div class="finance-chart">

                ${months.map(m => `

                    <div class="finance-column">

                        <div class="finance-bars">

                            <div
                                class="income-bar"
                                title="${money(m.revenue)}"
                                style="height:${
                                    m.revenue / max * 100
                                }%">
                            </div>

                            <div
                                class="expense-bar"
                                title="${money(m.expenses)}"
                                style="height:${
                                    m.expenses / max * 100
                                }%">
                            </div>

                        </div>

                        <small>${m.label}</small>

                    </div>

                `).join("")}

            </div>

        </div>

        <div class="panel payment-panel">

            <h2>Confirmed transactions</h2>

            ${table(

                ["Member", "Amount", "Method", "Date"],

                monthlyPayments.slice().reverse().map(p => `
                    <tr>

                        <td>
                            ${esc(
                                member(p.memberId)?.name ||
                                "Unknown"
                            )}
                        </td>

                        <td>${money(p.amount)}</td>

                        <td>${esc(p.method)}</td>

                        <td>${esc(p.date)}</td>

                    </tr>
                `)
            )}

        </div>`;
}


/* =====================================================
   AUTOMATIC EXPIRY NOTIFICATIONS
   ===================================================== */

function renderExpiryNotifications() {

    const expiring = db.members
        .filter(m => status(m) === "Expiring")
        .sort((a, b) => days(a) - days(b));

    const expired = db.members
        .filter(m => status(m) === "Expired")
        .sort((a, b) => days(b) - days(a));

    function notificationRow(m, type) {

        const remaining = days(m);

        const message = type === "expired"
            ? remaining === 0
                ? "Expired today"
                : `Expired ${Math.abs(remaining)} days ago`
            : `${remaining} day${remaining === 1 ? "" : "s"} left`;

        return `

            <div class="notification-row">

                <div class="notification-avatar">
                    ${esc(m.name.charAt(0).toUpperCase())}
                </div>

                <div class="notification-person">

                    <strong>${esc(m.name)}</strong>

                    <small>${esc(m.phone)}</small>

                    <small>
                        Expiry: ${esc(m.end)}
                    </small>

                </div>

                <div class="notification-right">

                    <span class="notification-status ${type}">
                        ${message}
                    </span>

                    <a
                        href="tel:${esc(m.phone)}"
                        class="call-member">
                        Call member
                    </a>

                </div>

            </div>
        `;
    }

    $("#app").innerHTML =

        pageHeader(
            "Notifications",
            "Automatic membership expiry alerts."
        ) +

        `<div class="stats">

            ${card(
                "Expiring soon",
                expiring.length,
                "Within next 2 days"
            )}

            ${card(
                "Expired memberships",
                expired.length,
                "Renewal required"
            )}

        </div>

        <div class="panel payment-panel">

            <h2 class="expiring-heading">
                Expiring memberships (${expiring.length})
            </h2>

            ${expiring.length
                ? expiring.map(m =>
                    notificationRow(m, "expiring")
                ).join("")
                : `<p class="notification-empty">
                    No memberships expiring soon.
                   </p>`
            }

        </div>

        <div class="panel payment-panel">

            <h2 class="expired-heading">
                Expired memberships (${expired.length})
            </h2>

            ${expired.length
                ? expired.map(m =>
                    notificationRow(m, "expired")
                ).join("")
                : `<p class="notification-empty">
                    No expired memberships.
                   </p>`
            }

        </div>`;
}


/* =====================================================
   CONNECT ALL PAGES
   ===================================================== */

// Remove Enquiries from navigation.

const enquiryIndex = pages.indexOf("Enquiries");

if (enquiryIndex !== -1) {
    pages.splice(enquiryIndex, 1);
}

// Keep existing dashboard and remaining modules.

const originalGymRender = render;

render = function() {

    $("#crumb").textContent = page;

    const alerts = db.members.filter(m =>
        ["Expiring", "Expired"].includes(status(m))
    ).length;

    $("#nav").innerHTML = pages.map(p => `

        <button
            class="${p === page ? "active" : ""}"
            onclick="go('${p}')">

            ${p}

            ${p === "Notifications" && alerts > 0
                ? `<span class="nav-count">${alerts}</span>`
                : ""
            }

        </button>

    `).join("");

    if (page === "Payments") {

        renderPayments();

    } else if (page === "Reports") {

        renderFinancialReports();

    } else if (page === "Notifications") {

        renderExpiryNotifications();

    } else {

        originalGymRender();

        const notificationButton = Array
            .from($("#nav").querySelectorAll("button"))
            .find(b => b.textContent.trim() === "Notifications");

        if (notificationButton && alerts > 0) {

            notificationButton.innerHTML =
                `Notifications
                 <span class="nav-count">${alerts}</span>`;
        }

        if (page === "Overview") {

            $("#app").querySelectorAll(".card em")
                .forEach(el => {

                    if (el.textContent === "Within 7 days") {
                        el.textContent = "Within 2 days";
                    }

                });
        }
    }
};


/* =====================================================
   AUTOMATIC DATE REFRESH
   ===================================================== */

let lastMembershipDate = date();

setInterval(() => {

    if ($("#workspace").hidden) return;

    if (date() !== lastMembershipDate) {

        if ($("#modal").open) return;

        lastMembershipDate = date();

        render();
    }

}, 15000);

document.addEventListener("visibilitychange", () => {

    if (
        !document.hidden &&
        !$("#workspace").hidden &&
        !$("#modal").open &&
        date() !== lastMembershipDate
    ) {
        lastMembershipDate = date();
        render();
    }

});

render();

/* =====================================================
   GYM OS 3.1 — AUTOMATIC RENEWAL PAYMENTS
   ===================================================== */

function renewalEligible(m) {

    if (!m || status(m) !== "Expired") {
        return false;
    }

    const payment = currentPayment(m);

    return payment && paymentPaid(payment);
}


/* =====================================================
   COMPLETE MEMBERSHIP RENEWAL
   ===================================================== */

function completeAutoRenewal(memberId, method, reference = "") {

    const m = member(memberId);

    if (!renewalEligible(m)) {
        alert("Membership is not eligible for renewal.");
        return false;
    }

    const fee = Number(m.fee);

    if (!Number.isFinite(fee) || fee <= 0) {
        alert("Invalid membership fee.");
        return false;
    }

    if (method === "UPI") {

        reference = reference.trim();

        if (!reference) {
            alert("Enter UPI transaction reference.");
            return false;
        }

        const duplicate = db.payments.some(
            p => p.reference === reference
        );

        if (duplicate) {
            alert("This UPI transaction is already recorded.");
            return false;
        }
    }

    const start = date();
    const end = addMembershipDays(start, 30);

    // Create a new confirmed payment record.

    db.payments.push({
        id: id(),
        memberId: m.id,
        cycleStart: start,
        cycleEnd: end,
        dueAmount: fee,
        amount: fee,
        method: method,
        date: start,
        paidAt: new Date().toISOString(),
        paymentStatus: "Paid",
        reference: reference,
        type: "Renewal"
    });

    // Activate the new membership cycle.

    m.start = start;
    m.end = end;
    m.plan = "Monthly";
    m.frozen = false;

    return true;
}


/* =====================================================
   RENEW VIA CASH
   ===================================================== */

function renewViaCash(memberId) {

    const m = member(memberId);

    if (!renewalEligible(m)) return;

    modal(
        "Renew via Cash",

        `
        <div class="renewal-summary">

            <h2>${esc(m.name)}</h2>

            <p>${esc(m.phone)}</p>

            <div class="renewal-amount">
                ${money(m.fee)}
            </div>

            <div class="membership-info">

                <div>
                    <span>New joining date</span>
                    <strong>${date()}</strong>
                </div>

                <div>
                    <span>Duration</span>
                    <strong>30 days</strong>
                </div>

                <div>
                    <span>New expiry date</span>
                    <strong>
                        ${addMembershipDays(date(), 30)}
                    </strong>
                </div>

            </div>

        </div>

        <label class="payment-confirmation">

            <input
                type="checkbox"
                name="verified"
                value="yes"
                required
            >

            I confirm that cash payment has been received.

        </label>
        `,

        x => {

            if (x.verified !== "yes") {
                alert("Please confirm cash payment.");
                return false;
            }

            return completeAutoRenewal(
                memberId,
                "Cash"
            );
        }
    );
}


/* =====================================================
   RENEW VIA UPI
   ===================================================== */

function renewViaUPI(memberId) {
 if(!getOwnerQR()){alert("Upload your UPI QR in Settings first.");go("Settings");return;}

    const m = member(memberId);

    if (!renewalEligible(m)) return;

    modal(
        "Renew via UPI",

        `
        <div class="upi-payment">

            <h2>${esc(m.name)}</h2>

            <p>${esc(m.phone)}</p>

            <div class="upi-amount">
                ${money(m.fee)}
            </div>

            <div class="upi-qr-box">

                <img
                    src="${esc(getOwnerQR())}"
                    alt="UPI payment QR"
                    onerror="
                        this.hidden=true;
                        this.nextElementSibling.hidden=false;
                    "
                >

                <p hidden>UPI QR image not available.</p>

            </div>

            <h3>Scan & Pay</h3>

            <p>Google Pay · PhonePe · Paytm · BHIM</p>

            <div class="membership-info">

                <div>
                    <span>New membership</span>
                    <strong>30 days</strong>
                </div>

                <div>
                    <span>New expiry</span>
                    <strong>
                        ${addMembershipDays(date(), 30)}
                    </strong>
                </div>

            </div>

            <div class="upi-warning">

                Verify payment in your UPI app before
                confirming membership renewal.

            </div>

        </div>
        ` +

        field(
            "reference",
            "UPI transaction reference",
            "text",
            ""
        ) +

        `
        <label class="payment-confirmation">

            <input
                type="checkbox"
                name="verified"
                value="yes"
                required
            >

            I have verified that payment was received.

        </label>
        `,

        x => {

            if (x.verified !== "yes") {
                alert("Please verify payment first.");
                return false;
            }

            return completeAutoRenewal(
                memberId,
                "UPI",
                x.reference || ""
            );
        }
    );
}


/* =====================================================
   AUTOMATIC RENEWAL LIST
   ===================================================== */

function renderRenewalList() {

    const expiredMembers = db.members.filter(
        renewalEligible
    );

    if (!expiredMembers.length) return "";

    return `

        <div class="panel renewal-panel">

            <div class="renewal-heading">

                <div>

                    <h2>Membership renewals</h2>

                    <p>
                        Expired members ready for renewal.
                    </p>

                </div>

                <span class="renewal-count">
                    ${expiredMembers.length}
                </span>

            </div>

            ${expiredMembers.map(m => `

                <div class="renewal-member">

                    <div class="renewal-member-top">

                        <div class="renewal-avatar">
                            ${esc(m.name.charAt(0).toUpperCase())}
                        </div>

                        <div class="renewal-person">

                            <strong>${esc(m.name)}</strong>

                            <small>${esc(m.phone)}</small>

                            <small>
                                Expired: ${esc(m.end)}
                            </small>

                        </div>

                        <span class="renewal-expired">
                            Expired
                        </span>

                    </div>

                    <div class="renewal-fee">

                        <span>Renewal fee</span>

                        <strong>${money(m.fee)}</strong>

                    </div>

                    <div class="renewal-actions">

                        <button
                            class="ghost"
                            onclick="renewViaCash('${esc(m.id)}')">

                            Renew via Cash

                        </button>

                        <button
                            class="primary"
                            onclick="renewViaUPI('${esc(m.id)}')">

                            Renew via UPI

                        </button>

                    </div>

                </div>

            `).join("")}

        </div>
    `;
}


/* =====================================================
   CONNECT WITH EXISTING PAYMENTS PAGE
   ===================================================== */

const previousPaymentsRender31 = renderPayments;

renderPayments = function() {

    // Preserve all existing payment records and filters.

    previousPaymentsRender31();

    const renewalHTML = renderRenewalList();

    if (renewalHTML) {

        const stats = $("#app").querySelector(".stats");

        if (stats) {

            stats.insertAdjacentHTML(
                "afterend",
                renewalHTML
            );

        } else {

            $("#app").insertAdjacentHTML(
                "beforeend",
                renewalHTML
            );
        }
    }
};

render();

/* ==============================================
   GYM OS — MOBILE SIDEBAR CONTROLLER
   ============================================== */

(function () {

    const sidebar = document.getElementById("sidebar");
    const menu = document.getElementById("menu");
    const nav = document.getElementById("nav");

    if (!sidebar || !menu || !nav) return;

    let overlay = document.getElementById("mobileOverlay");

    if (!overlay) {

        overlay = document.createElement("div");
        overlay.id = "mobileOverlay";
        overlay.hidden = true;

        document.body.appendChild(overlay);
    }

    function isMobile() {
        return window.innerWidth <= 768;
    }

    function openMobileSidebar() {

        if (!isMobile()) return;

        overlay.hidden = false;
        sidebar.classList.add("open");
        overlay.classList.add("active");

        menu.setAttribute("aria-expanded", "true");

        document.body.style.overflow = "hidden";
    }

    function closeMobileSidebar() {

        sidebar.classList.remove("open");
        overlay.classList.remove("active");
        overlay.hidden = true;

        menu.setAttribute("aria-expanded", "false");

        document.body.style.overflow = "";
    }

    // Replace previous menu click behaviour.

    const newMenu = menu.cloneNode(true);

    menu.replaceWith(newMenu);

    newMenu.setAttribute("aria-expanded", "false");

    newMenu.addEventListener("click", function () {

        if (sidebar.classList.contains("open")) {

            closeMobileSidebar();
            newMenu.setAttribute("aria-expanded", "false");

        } else {

            openMobileSidebar();
            newMenu.setAttribute("aria-expanded", "true");
        }
    });

    // Close sidebar when clicking outside.

    overlay.addEventListener("click", function () {

        closeMobileSidebar();
        newMenu.setAttribute("aria-expanded", "false");
    });

    // Close sidebar after selecting a page.

    nav.addEventListener("click", function (event) {

        if (isMobile() && event.target.closest("button, a")) {

            closeMobileSidebar();
            newMenu.setAttribute("aria-expanded", "false");
        }
    });

    // Close using Escape key.

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {

            closeMobileSidebar();
            newMenu.setAttribute("aria-expanded", "false");
        }
    });

    // Reset when switching to desktop.

    window.addEventListener("resize", function () {

        if (!isMobile()) {

            closeMobileSidebar();
            newMenu.setAttribute("aria-expanded", "false");
        }
    });

    closeMobileSidebar();

})();

const renderBeforeProfile=render;
render=function(){renderBeforeProfile();if(page!=="Settings"||typeof ownerProfile==='undefined')return;const panel=document.createElement('div');panel.className='settings-grid';panel.innerHTML=`<div class="panel settings-panel"><h2>Owner profile</h2><form id="profileForm"><label>Full name<input name="name" required maxlength="80" value="${esc(ownerProfile.name)}"></label><label>Registered email<input readonly value="${esc(ownerAccountEmail)}"></label><label>Gym name<input name="gymName" maxlength="100" value="${esc(ownerProfile.gymName)}"></label><button class="primary">Save profile</button></form></div><div class="panel settings-panel"><h2>Payment settings</h2><p>Upload your UPI QR code.</p>${ownerProfile.qrImage?`<img class="profileQR" src="${esc(ownerProfile.qrImage)}" alt="UPI QR">`:''}<input id="qrFile" type="file" accept="image/png,image/jpeg,image/webp"><div class="settings-actions"><button class="primary" id="qrSave">Save QR code</button><button class="ghost" id="qrRemove">Remove QR</button></div></div><div class="panel settings-panel"><h2>Account</h2><button class="ghost danger" id="signout">Sign out</button></div>`;$('#app').append(panel);async function persist(next){if(busy)return;busy=true;$('#workspace').inert=true;try{ownerProfile=await profileAPI('PUT',next);updateOwnerHeader();render();alert('Settings saved')}catch(e){alert(e.message)}finally{busy=false;$('#workspace').inert=false}}$('#profileForm').onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));persist({...ownerProfile,name:v.name.trim(),gymName:v.gymName.trim()})};$('#qrSave').onclick=async()=>{try{const file=$('#qrFile').files[0];if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('Choose a PNG, JPG or WEBP under 5 MB');const bitmap=await createImageBitmap(file);const c=document.createElement('canvas'),scale=Math.min(1,700/Math.max(bitmap.width,bitmap.height));c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.imageSmoothingEnabled=false;ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();const qrImage=c.toDataURL('image/png');if(qrImage.length>400000)throw Error('Use a smaller cropped QR');await persist({...ownerProfile,qrImage})}catch(e){alert(e.message)}};$('#qrRemove').onclick=()=>{if(confirm('Remove QR?'))persist({...ownerProfile,qrImage:''})};$('#signout').onclick=()=>{if(confirm('Sign out?'))location.reload()}};
