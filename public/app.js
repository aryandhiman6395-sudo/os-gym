const $=s=>document.querySelector(s), money=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format, today=()=>new Date().toLocaleDateString('en-CA'), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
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

    if (days(m) <= 0) return "Expired";

    if (m.frozen) return "Frozen";

    const p = currentPayment(m);

    if (
        !p ||
        !paymentPaid(p) ||
        Number(p.amount || 0) <= 0 ||
        m.start > date()
    ) {
        return "Inactive";
    }

    if (days(m) <= 2) return "Expiring";

    return "Active";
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
function memberTable(ms){return table(['Member','Plan','Expiry','Status','Actions'],ms.map(m=>`<tr><td><b>${esc(m.name)}</b><small>${esc(m.phone)}</small></td><td>${esc(m.plan)}</td><td>${esc(m.end)}</td><td>${pill(m)}</td><td><button class="ghost" onclick="editMember('${m.id}')">Edit / Renew</button> <button class="ghost" onclick="freeze('${m.id}')">${m.frozen?'Unfreeze':'Freeze'}</button> <button class="ghost danger" onclick="removeRecord('members','${m.id}')">Delete</button></td></tr>`))}function freeze(i){let m=member(i);m.frozen=!m.frozen;save()}
function removeRecord(k, i, customConfirmed = false) {

    if (k === "members") {

        const m = member(i);

        if (!m) return;

       const confirmed = customConfirmed === true || confirm(
    `Delete ${m.name}?\n\n` +
    "Confirmed payments will remain in financial reports.\n" +
    "Pending fees will be removed."
);

        if (!confirmed) return;

        // Preserve confirmed payment history
        db.payments.forEach(p => {

            if (p.memberId === i && paymentPaid(p)) {

                p.memberName = m.name;
                p.memberPhone = m.phone;
                p.memberDeleted = true;

            }

        });

        // Remove only unpaid records
        db.payments = db.payments.filter(p =>
            p.memberId !== i || paymentPaid(p)
        );

        // Preserve attendance history
        db.attendance.forEach(a => {

            if (a.memberId === i) {

                a.memberName = m.name;
                a.memberDeleted = true;

            }

        });

        // Remove member
        db.members = db.members.filter(m =>
            m.id !== i
        );

        const dialog = document.getElementById("modal");

        if (dialog?.open) {
            dialog.close();
        }

        save();

        return;
    }

    if (confirm("Delete this record?")) {

        db[k] = db[k].filter(x => x.id !== i);

        save();
    }
}
const field=(name,label,type='text',value='',opts=[])=>`<label>${label}${type==='select'?`<select name="${name}" required>${opts.map(o=>`<option value="${esc(o.value??o)}" ${(o.value??o)===value?'selected':''}>${esc(o.label??o)}</option>`).join('')}</select>`:`<input name="${name}" type="${type}" value="${esc(value)}" ${type==='number'?'min="0" step="0.01"':''} required>`}</label>`;function modal(title,html,fn){$('#modalTitle').textContent=title;$('#fields').innerHTML=html;$('#form').onsubmit=e=>{e.preventDefault();let x=Object.fromEntries(new FormData(e.target));if(fn(x)!==false){$('#modal').close();save()}};$('#modal').showModal()}function editMember(i){let m=member(i)||{};modal(i?'Edit / renew membership':'New member',field('name','Full name','text',m.name)+field('phone','Phone','tel',m.phone)+field('plan','Plan','select',m.plan||'Monthly',['Monthly','Quarterly','Half-yearly','Annual','Custom'])+field('start','Start date','date',m.start||date())+field('end','Expiry date','date',m.end||date()),x=>{if(x.end<x.start){alert('Expiry must be on or after start date');return false}if(!/^\d{10}$/.test(x.phone)){alert('Enter a 10-digit phone number');return false}if(i)Object.assign(m,x);else db.members.push({...x,id:id(),frozen:false})})}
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
                   
                    start: x.start || date(),
end: addMembershipDays(x.start || date(), 30),
                    frozen: false
                };

                db.members.push(newMember);

                createPendingPayment(newMember);
                if (window.matchMedia("(max-width: 767px)").matches) {
    page = "Members";
    filter = "All";
    query = "";
}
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
        showRenewalPaymentPending();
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

function confirmCashPayment(paymentId, confirmed = false) {

    const p = db.payments.find(x => x.id === paymentId);

    if (!p || paymentPaid(p)) return;

    const m = member(p.memberId);

    if (!confirmed && !confirm(
    `Confirm cash payment of ${money(p.dueAmount)} ` +
    `from ${m?.name || "member"}?`
)) return;

    p.amount = Number(p.dueAmount);
    p.paymentStatus = "Paid";
    p.method = "Cash";
    p.date = date();
    p.paidAt = new Date().toISOString();

    return save();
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

       `<label>
    UPI Reference ID (Optional)

    <input
        type="text"
        name="reference"
        placeholder="Enter transaction reference"
        maxlength="100"
        autocomplete="off"
    >
</label>` +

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

            const reference = String(x.reference || "").trim();

if (reference && db.payments.some(q =>
    q.id !== p.id &&
    String(q.reference || "").trim() === reference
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
    const visiblePayments = db.payments.filter(p =>
    db.members.some(m => m.id === p.memberId)
);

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

    const rows = visiblePayments
        .filter(p =>
           paymentFilter === "All" ||

(paymentFilter === "Paid" && paymentPaid(p)) ||

(paymentFilter === "Unpaid" && !paymentPaid(p)) ||

(window.innerWidth >= 768 &&
    paymentFilter === "Cash" &&
    paymentPaid(p) &&
    p.method === "Cash") ||

(window.innerWidth >= 768 &&
    paymentFilter === "UPI" &&
    paymentPaid(p) &&
    p.method === "UPI")
        )
        .slice()
        .reverse()
        .map(p => {

            const m = paymentMember(p);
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
                                paymentMember(p)?.name||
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

    const renewalHTML = "";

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
render=function(){renderBeforeProfile();if(page!=="Settings"||typeof ownerProfile==='undefined')return;const panel=document.createElement('div');panel.className='settings-grid';panel.innerHTML=`<div class="panel settings-panel"><h2>Owner profile</h2><form id="profileForm">

    <div class="owner-profile-row">

        <label>First Name
            <input name="firstName" required maxlength="40"
            value="${esc(ownerProfile.firstName || (ownerProfile.name || '').split(' ')[0])}">
        </label>

        <label>Last Name
            <input name="lastName" maxlength="39"
            value="${esc(ownerProfile.lastName ?? (ownerProfile.name || '').split(' ').slice(1).join(' '))}">
        </label>

    </div>

    <label>Gym Name
        <input name="gymName" maxlength="100"
        value="${esc(ownerProfile.gymName || '')}">
    </label>

    <div class="owner-profile-row">

        <label>State
            <input name="state" maxlength="60"
            value="${esc(ownerProfile.state || '')}">
        </label>

        <label>City
            <input name="city" maxlength="60"
            value="${esc(ownerProfile.city || '')}">
        </label>

    </div>

    <label>Email Address
        <input type="email" readonly
        value="${esc(ownerAccountEmail || '')}">
    </label>

    <label>Contact Number
        <input name="contact" type="tel"
        maxlength="10" pattern="[6-9][0-9]{9}"
        value="${esc(ownerProfile.contact || '')}">
    </label>

    <div class="owner-profile-actions">

    <button type="button"
        id="ownerEditBtn"
        class="ghost">
        Edit
    </button>

    <button type="submit"
        id="ownerSaveBtn"
        class="primary"
        disabled>
        Save Changes
    </button>

</div>

</form>
</div><div class="panel settings-panel"><h2>Payment settings</h2><p>Upload your UPI QR code.</p>${ownerProfile.qrImage?`<img class="profileQR" src="${esc(ownerProfile.qrImage)}" alt="UPI QR">`:''}<input id="qrFile" type="file" accept="image/png,image/jpeg,image/webp"><div class="settings-actions"><button class="primary" id="qrSave">Save QR code</button><button class="ghost" id="qrRemove">Remove QR</button></div></div><div class="panel settings-panel"><h2>Account</h2><button class="ghost danger" id="signout">Sign out</button></div>`;$('#app').append(panel);async function persist(next){if(busy)return;busy=true;$('#workspace').inert=true;try{ownerProfile=await profileAPI('PUT',next);updateOwnerHeader();render();alert('Settings saved')}catch(e){alert(e.message)}finally{busy=false;$('#workspace').inert=false}}$('#profileForm').onsubmit = e => {

    e.preventDefault();

    const v = Object.fromEntries(
        new FormData(e.target)
    );

    const firstName = v.firstName.trim();
    const lastName = v.lastName.trim();

    if (!firstName) {
        return alert("Enter your first name.");
    }

    persist({
        ...ownerProfile,

        firstName,
        lastName,

        name: `${firstName} ${lastName}`.trim(),

        gymName: v.gymName.trim(),
        state: v.state.trim(),
        city: v.city.trim(),
        contact: v.contact.trim()
    });

};
$('#qrSave').onclick=async()=>{try{const file=$('#qrFile').files[0];if(!file||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('Choose a PNG, JPG or WEBP under 5 MB');const bitmap=await createImageBitmap(file);const c=document.createElement('canvas'),scale=Math.min(1,700/Math.max(bitmap.width,bitmap.height));c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.imageSmoothingEnabled=false;ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();const qrImage=c.toDataURL('image/png');if(qrImage.length>400000)throw Error('Use a smaller cropped QR');await persist({...ownerProfile,qrImage})}catch(e){alert(e.message)}};$('#qrRemove').onclick=()=>{if(confirm('Remove QR?'))persist({...ownerProfile,qrImage:''})};$('#signout').onclick = () => signOutOwner()};
/* =========================================
   GYM OS 4.2 — PREMIUM OVERVIEW
   ========================================= */

function gymIcon(name) {

    const icons = {
        users: `<circle cx="12" cy="7" r="3"/>
                <path d="M5 21v-3a7 7 0 0 1 14 0v3Z"/>
                <circle cx="4" cy="10" r="2"/>
                <circle cx="20" cy="10" r="2"/>`,

        crown: `<path d="m3 7 5 5 4-8 4 8 5-5-3 13H6Z"/>`,

        calendar: `<rect x="3" y="5" width="18" height="16" rx="2"/>
                   <path d="M7 2v6M17 2v6M3 11h18M8 15h2M14 15h2"/>`,

        wallet: `<rect x="3" y="5" width="18" height="15" rx="3"/>
                 <path d="M21 10h-7v5h7M16 12.5h1"/>`,

        receipt: `<rect x="5" y="3" width="14" height="18" rx="2"/>
                  <path d="M8 8h8M8 12h8M8 16h5"/>`,

        cash: `<rect x="2" y="5" width="20" height="14" rx="2"/>
               <circle cx="12" cy="12" r="3"/>
               <path d="M5 9v6M19 9v6"/>`,

        chart: `<path d="M5 20V12M12 20V7M19 20V3"
                      stroke-width="5"/>`,

        refresh: `<path d="M20 7a9 9 0 0 0-16 4M20 3v5h-5
                          M4 17a9 9 0 0 0 16-4M4 21v-5h5"/>`,

        dumbbell: `<path d="M7 12h10M2 9v6M5 5v14
                           M19 5v14M22 9v6"
                           stroke-width="4"/>`,

        check: `<path d="m5 12 4 4L19 6"/>`,

        arrow: `<path d="M5 19 19 5M9 5h10v10"/>`
    };

    return `
        <svg viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="2"
             stroke-linecap="round"
             stroke-linejoin="round"
             aria-hidden="true">
            ${icons[name] || icons.check}
        </svg>
    `;
}


function overviewCard(icon, title, value, caption) {

    return `
        <div class="ov-card">

            <div class="ov-icon">
                ${gymIcon(icon)}
            </div>

            <div class="ov-card-title">
                ${title}
            </div>

            <strong class="ov-value">
                ${value}
            </strong>

            <div class="ov-caption">

                <span class="ov-mini-icon">
                    ${gymIcon("check")}
                </span>

                ${caption}

            </div>

        </div>
    `;
}


let overviewMonths = 6;


function changeOverviewMonths(value) {

    overviewMonths = Number(value) === 12 ? 12 : 6;

    renderPremiumOverview();
}


function renderPremiumOverview() {

    const paid = db.payments.filter(paymentPaid);

    const revenue = sum(
        paid.filter(p => p.date?.startsWith(month()))
    );

    const expenses = sum(
        db.expenses.filter(e => e.date?.startsWith(month()))
    );

    const active = db.members.filter(m =>
        ["Active", "Expiring"].includes(status(m))
    ).length;

    const expired = db.members.filter(m =>
        status(m) === "Expired"
    ).length;

    const soon = db.members.filter(m =>
        status(m) === "Expiring"
    ).sort((a, b) => days(a) - days(b));

    const months = Array.from(
        { length: overviewMonths },
        (_, i) => {

            const d = new Date();

            d.setDate(1);

            d.setMonth(
                d.getMonth() - overviewMonths + 1 + i
            );

            const key = d.getFullYear() + "-" +
                String(d.getMonth() + 1).padStart(2, "0");

            return {
                label: d.toLocaleString("en", {
                    month: "short"
                }),

                value: sum(
                    paid.filter(p => p.date?.startsWith(key))
                )
            };
        }
    );

    const max = Math.max(
        1,
        ...months.map(m => m.value)
    );

    const recent = db.members
        .slice(-5)
        .reverse();

    $("#app").innerHTML = `

        <section class="premium-overview">

            <!-- HERO -->

            <div class="ov-hero">

                <div class="ov-hero-text">

                    <h1>Gym overview</h1>

                    <p>Your business at a glance.</p>

                </div>

                <button class="ov-add"
                    onclick="editMember()">

                    + Add member

                </button>

                <div class="ov-hero-art">
                    ${gymIcon("dumbbell")}
                </div>

            </div>


            <!-- SIX STATISTIC CARDS -->

            <div class="ov-stats">

                ${overviewCard(
                    "users",
                    "Total members",
                    db.members.length,
                    "All registered members"
                )}

                ${overviewCard(
                    "crown",
                    "Active memberships",
                    active,
                    "Valid memberships"
                )}

                ${overviewCard(
                    "calendar",
                    "Expired memberships",
                    expired,
                    "Renewal required"
                )}

                ${overviewCard(
                    "wallet",
                    "Monthly revenue",
                    money(revenue),
                    "Payments received"
                )}

                ${overviewCard(
                    "receipt",
                    "Monthly expenses",
                    money(expenses),
                    "Recorded expenses"
                )}

                ${overviewCard(
                    "cash",
                    "Net cash flow",
                    money(revenue - expenses),
                    "Revenue less expenses"
                )}

            </div>


            <!-- REVENUE AND WATCHLIST -->

            <div class="ov-panels">

                <div class="ov-panel ov-revenue">

                    <div class="ov-panel-header">

                        <h2>
                            ${gymIcon("chart")}
                            Revenue trend
                        </h2>

                        <select
                            aria-label="Revenue period"
                            onchange="changeOverviewMonths(this.value)">

                            <option value="6"
                                ${overviewMonths === 6
                                    ? "selected" : ""}>
                                Last six months
                            </option>

                            <option value="12"
                                ${overviewMonths === 12
                                    ? "selected" : ""}>
                                Last 12 months
                            </option>

                        </select>

                    </div>

                    <div class="ov-chart">

                        <div class="ov-axis">

                            <span>${money(max)}</span>

                            <span>${money(max / 2)}</span>

                            <span>₹0</span>

                        </div>

                        <div class="ov-plot">

                            ${months.map(m => `

                                <div class="ov-column">

                                    <div class="ov-bar-area">

                                        <div class="ov-bar"
                                            style="height:${
                                                Math.max(
                                                    0,
                                                    m.value / max * 100
                                                )
                                            }%">

                                            <span>
                                                ${money(m.value)}
                                            </span>

                                        </div>

                                    </div>

                                    <small>${m.label}</small>

                                </div>

                            `).join("")}

                        </div>

                    </div>

                </div>


                <div class="ov-panel ov-watchlist">

                    <h2>

                        ${gymIcon("refresh")}

                        Renewal watchlist

                    </h2>

                    ${soon.length ? soon.map(m => `

                        <div class="ov-watch-member">

                            <strong>${esc(m.name)}</strong>

                            <small>${esc(m.phone)}</small>

                            <span>${days(m)} days left</span>

                        </div>

                    `).join("") : `

                        <p>No upcoming expiries.</p>

                        <div class="ov-empty-art">

                            ${gymIcon("calendar")}

                        </div>

                    `}

                </div>

            </div>


            <!-- RECENT MEMBERS -->

            <div class="ov-panel ov-recent">

                <div class="ov-panel-header">

                    <h2>

                        ${gymIcon("users")}

                        Recent members

                    </h2>

                    <button class="ov-view-all"
                        onclick="go('Members')">

                        View all →

                    </button>

                </div>

                ${table(
                    [
                        "Member",
                        "Joining",
                        "Expiry",
                        "Remaining",
                        "Status"
                    ],

                    recent.map(m => `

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

                        </tr>

                    `)
                )}

            </div>

        </section>
    `;
}


/* CONNECT PREMIUM OVERVIEW */

const renderBefore42 = render;

render = function() {

    renderBefore42();

    if (page === "Overview") {

        renderPremiumOverview();

    }
};

render();
/* =========================================
   GYM OS 4.3 — PREMIUM MEMBERS
   ========================================= */

function premiumMemberCard(m) {

    const memberStatus = status(m);

    const payment = currentPayment(m);

    const paymentLabel = !payment
        ? "Not linked"
        : paymentPaid(payment)
            ? "Paid"
            : "Unpaid";

    const remaining = Math.max(0, days(m));

    const progress = Math.min(
        100,
        remaining / 30 * 100
    );

    const initials = String(m.name || "M")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(n => n.charAt(0))
        .join("")
        .toUpperCase();

    return `

        <article class="pm-card">

            <div class="pm-card-top">

                <div class="pm-avatar">
                    ${esc(initials)}
                </div>

                <details class="pm-options">

                    <summary>⋯</summary>

                    <div class="pm-dropdown">

                        <button
                            onclick="editMember('${m.id}')">
                            Edit member
                        </button>

                        <button
                            onclick="freeze('${m.id}')">
                            ${m.frozen ? "Unfreeze" : "Freeze"}
                        </button>

                        <button class="pm-delete"
                            onclick="removeRecord('members','${m.id}')">
                            Delete member
                        </button>

                    </div>

                </details>

            </div>


            <div class="pm-person">

                <h3>${esc(m.name)}</h3>

                <p>${esc(m.phone)}</p>

            </div>


            <div class="pm-badges">

                <span class="pm-status ${memberStatus}">
                    ${memberStatus}
                </span>

                <span class="pm-payment ${
                    paymentLabel === "Paid"
                        ? "paid"
                        : "unpaid"
                }">
                    ${paymentLabel}
                </span>

            </div>


            <div class="pm-details">

                <div>
                    <span>Monthly fee</span>
                    <strong>${money(Number(m.fee || 0))}</strong>
                </div>

                <div>
                    <span>Joining date</span>
                    <strong>${esc(m.start)}</strong>
                </div>

                <div>
                    <span>Expiry date</span>
                    <strong>${esc(m.end)}</strong>
                </div>

                <div>
                    <span>Days remaining</span>
                    <strong>${remaining} days</strong>
                </div>

            </div>


            <div class="pm-progress">

                <div class="pm-progress-track">

                    <div
                        class="pm-progress-fill ${memberStatus}"
                        style="width:${progress}%">
                    </div>

                </div>

            </div>


            <div class="pm-actions">

                <button class="pm-edit"
                    onclick="editMember('${m.id}')">

                    Edit

                </button>

                <button class="pm-renew"
                    onclick="renewMembership('${m.id}')">

                    Renew

                </button>

            </div>

        </article>
    `;
}


/* MEMBER SEARCH AND FILTER */

function updatePremiumMembers() {

    const searchValue = query.trim().toLowerCase();

    const members = db.members.filter(m => {

        const matchesSearch =
            `${m.name} ${m.phone}`
                .toLowerCase()
                .includes(searchValue);

        const p = currentPayment(m);

const isInactive =
    !["Active", "Expiring"].includes(status(m));

const memberFilterStatus =
    window.innerWidth >= 768
        ? (isInactive ? "Inactive" : "Active")
        : status(m);

const matchesStatus =
    filter === "All" ||
    memberFilterStatus === filter;

        return matchesSearch && matchesStatus;

    }).slice().reverse();

    const container =
        document.getElementById("premiumMemberResults");

    if (!container) return;

    container.innerHTML = members.length

        ? members.map(premiumMemberCard).join("")

        : `
            <div class="pm-empty">

                ${gymIcon("users")}

                <h3>No members found</h3>

                <p>Try another search or add a new member.</p>

            </div>
        `;

    const count =
        document.getElementById("premiumMemberCount");

    if (count) {

        count.textContent =
            `Showing ${members.length} of ${db.members.length} members`;

    }
}


/* MAIN MEMBERS PAGE */

function renderPremiumMembers() {

    const active = db.members.filter(m =>
        ["Active", "Expiring"].includes(status(m))
    ).length;

    const expired = db.members.filter(m =>
        status(m) === "Expired"
    ).length;

    $("#app").innerHTML = `

        <section class="premium-members">

            <div class="pm-header">

                <div>

                    <h1>Members</h1>

                    <p>Manage your gym community.</p>

                </div>

                <button class="ov-add"
                    onclick="editMember()">

                    + Add member

                </button>

            </div>


            <div class="pm-stats">

                ${overviewCard(
                    "users",
                    "Total members",
                    db.members.length,
                    "Registered members"
                )}

                ${overviewCard(
                    "crown",
                    "Active",
                    active,
                    "Valid memberships"
                )}

                ${overviewCard(
                    "calendar",
                    "Expired",
                    expired,
                    "Renewal required"
                )}

            </div>


            <div class="pm-toolbar">

                <div class="pm-search">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2">

                        <circle cx="10" cy="10" r="6"/>

                        <path d="m15 15 5 5"/>

                    </svg>

                    <input
                        id="pmSearch"
                        type="search"
                        placeholder="Search name or phone"
                        value="${esc(query)}"
                    >

                </div>

                <select id="pmFilter"
                    aria-label="Filter membership status">

                    ${(window.innerWidth >= 768
    ? ["All", "Active", "Inactive"]
    : ["All", "Active", "Expiring", "Expired", "Frozen"]
).map(s => `

                        <option
                            value="${s}"
                            ${filter === s ? "selected" : ""}>

                            ${s === "All" ? "All status" : s}

                        </option>

                    `).join("")}

                </select>

            </div>


            <div id="premiumMemberCount"
                class="pm-count">
            </div>


            <div class="pm-grid"
                id="premiumMemberResults">
            </div>

        </section>
    `;


    document.getElementById("pmSearch")
        .oninput = function() {

            query = this.value;

            updatePremiumMembers();

        };


    document.getElementById("pmFilter")
        .onchange = function() {

            filter = this.value;

            updatePremiumMembers();

        };


    updatePremiumMembers();
}


/* CONNECT MEMBERS PAGE */

const renderBefore43 = render;

render = function() {

    renderBefore43();

    if (page === "Members") {

        renderPremiumMembers();

    }
};

render();
/* =========================================
   GYM OS 4.4 — PREMIUM MEMBERSHIPS
   ========================================= */

function enhanceMembershipDesign() {

    const app = document.getElementById("app");

    if (!app) return;

    app.classList.toggle(
        "premium-memberships",
        page === "Memberships"
    );

    if (page !== "Memberships") return;

    const icons = [

        `<circle cx="9" cy="8" r="3"/>
         <path d="M3 21v-3a6 6 0 0 1 12 0v3"/>
         <path d="M16 5a3 3 0 0 1 0 6"/>
         <path d="M21 21v-3a6 6 0 0 0-4-5"/>`,

        `<circle cx="12" cy="12" r="9"/>
         <path d="m8 12 3 3 5-6"/>`,

        `<circle cx="12" cy="12" r="9"/>
         <path d="M12 7v5l3 2"/>`,

        `<rect x="3" y="5" width="18" height="16" rx="3"/>
         <path d="M7 3v4M17 3v4M3 10h18"/>
         <path d="m9 14 6 4m0-4-6 4"/>`

    ];

    app.querySelectorAll(".stats > *")
        .forEach((card, index) => {

            if (card.querySelector(".ms-icon")) return;

            const icon = document.createElement("div");

            icon.className = "ms-icon";

            icon.innerHTML = `

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    ${icons[index % icons.length]}

                </svg>

            `;

            card.prepend(icon);

        });

    app.querySelectorAll("tbody tr")
        .forEach(row => {

            const content = row.textContent;

            row.classList.remove(
                "ms-expired",
                "ms-expiring",
                "ms-active"
            );

            if (/\bExpired\b/i.test(content)) {

                row.classList.add("ms-expired");

            } else if (/\bExpiring\b/i.test(content)) {

                row.classList.add("ms-expiring");

            } else if (/\bActive\b/i.test(content)) {

                row.classList.add("ms-active");

            }

        });
}


/* CONNECT WITH EXISTING RENDER */

const renderBefore44 = render;

render = function() {

    renderBefore44();

    enhanceMembershipDesign();

};
/* =========================================
   GYM OS — PREMIUM PAYMENTS DESIGN
   ========================================= */

function enhancePaymentsDesign() {

    const app = document.getElementById("app");

    if (!app) return;

    app.classList.toggle(
        "premium-payments",
        page === "Payments"
    );

    if (page !== "Payments") return;

    const icons = [

        `<rect x="3" y="5" width="18" height="15" rx="3"/>
         <path d="M3 9h18"/>
         <path d="M16 15h2"/>`,

        `<rect x="5" y="3" width="14" height="18" rx="2"/>
         <path d="M9 8h6M9 12h6M9 16h4"/>`,

        `<rect x="2" y="5" width="20" height="14" rx="3"/>
         <circle cx="12" cy="12" r="3"/>
         <path d="M5 12h1M18 12h1"/>`,

        `<path d="m5 3 8 9-8 9"/>
         <path d="m12 3 8 9-8 9"/>`

    ];

    /* Premium statistics icons */

    app.querySelectorAll(".stats > *")
        .forEach((card, index) => {

            if (card.querySelector(".pay-stat-icon")) return;

            const icon = document.createElement("div");

            icon.className = "pay-stat-icon";

            icon.innerHTML = `

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    ${icons[index % icons.length]}

                </svg>

            `;

            card.prepend(icon);

        });


    /* Payment status styling */

    app.querySelectorAll("tbody tr")
        .forEach(row => {

            const content = row.textContent;

            row.classList.remove(
                "pay-paid",
                "pay-unpaid"
            );

            if (/\bUnpaid\b/i.test(content)) {

                row.classList.add("pay-unpaid");

            } else if (/\bPaid\b/i.test(content)) {

                row.classList.add("pay-paid");

            }

        });


    /* Cash and UPI button styling */

    app.querySelectorAll("button")
        .forEach(button => {

            const label = button.textContent.trim();

            if (/\bcash\b/i.test(label)) {

                button.classList.add("pay-cash-btn");

            }

            if (/\bupi\b/i.test(label)) {

                button.classList.add("pay-upi-btn");

            }

        });


    /* Quick information panel */

    if (!app.querySelector(".pay-quick-info")) {

        const info = document.createElement("div");

        info.className = "pay-quick-info";

        info.innerHTML = `

            <div class="pay-info-icon">i</div>

            <div class="pay-info-content">

                <strong>Quick Info</strong>

                <p>Keep track of all payments and dues easily.</p>

            </div>

        `;

        app.appendChild(info);

    }

}


/* CONNECT WITH EXISTING SYSTEM */

const renderBefore45 = render;

render = function() {

    renderBefore45();

    enhancePaymentsDesign();

};
/* =========================================
   GYM OS 4.6 — PREMIUM FINANCIAL REPORTS
   ========================================= */

function enhanceReportsDesign() {

    const app = document.getElementById("app");

    if (!app) return;

    const isReports = [
        "Reports",
        "Financial Reports"
    ].includes(page);

    app.classList.toggle(
        "premium-reports",
        isReports
    );

    if (!isReports) return;


    /* FINANCIAL ICONS */

    const reportIcons = {

        revenue: `
            <path d="M3 18 10 11l4 4 7-10"/>
            <path d="M15 5h6v6"/>
            <path d="M3 22h18"/>
        `,

        cash: `
            <rect x="2" y="5" width="20"
                height="14" rx="3"/>
            <circle cx="12" cy="12" r="3"/>
            <path d="M5 12h1M18 12h1"/>
        `,

        upi: `
            <path d="m5 3 8 9-8 9"/>
            <path d="m12 3 8 9-8 9"/>
        `,

        expenses: `
            <rect x="5" y="3" width="14"
                height="18" rx="2"/>
            <path d="M9 8h6M9 12h6M9 16h4"/>
        `,

        pending: `
            <circle cx="12" cy="12" r="9"/>
            <path d="M12 7v5l4 2"/>
        `,

        balance: `
            <rect x="3" y="5" width="18"
                height="15" rx="3"/>
            <path d="M3 9h18M16 15h2"/>
        `

    };


    /* PREMIUM STATISTICS CARDS */

    app.querySelectorAll(".stats > *")
        .forEach(card => {

            if (card.querySelector(".report-stat-icon")) {
                return;
            }

            const label = card.textContent.toLowerCase();

            let type = "balance";

            if (label.includes("cash")) {

                type = "cash";

            } else if (label.includes("upi")) {

                type = "upi";

            } else if (label.includes("pending")) {

                type = "pending";

            } else if (label.includes("expense")) {

                type = "expenses";

            } else if (label.includes("revenue")) {

                type = "revenue";

            }

            card.classList.add("report-stat-card");

            card.classList.add("report-" + type);

            const icon = document.createElement("div");

            icon.className = "report-stat-icon";

            icon.innerHTML = `

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    ${reportIcons[type]}

                </svg>

            `;

            card.prepend(icon);


            /* REVENUE HERO DECORATION */

            if (type === "revenue") {

                const graphic = document.createElement("div");

                graphic.className = "report-revenue-graphic";

                graphic.setAttribute("aria-hidden", "true");

                graphic.innerHTML = `

                    <svg viewBox="0 0 280 140">

                        <defs>

                            <linearGradient
                                id="reportGradient"
                                x1="0" y1="0"
                                x2="0" y2="1">

                                <stop offset="0%"
                                    stop-color="#9ee76d"
                                    stop-opacity=".6"/>

                                <stop offset="100%"
                                    stop-color="#9ee76d"
                                    stop-opacity="0"/>

                            </linearGradient>

                        </defs>

                        <path
                            d="M0 130
                               Q40 55 80 85
                               T150 48
                               T210 52
                               T270 12
                               L270 140 L0 140Z"
                            fill="url(#reportGradient)"/>

                        <path
                            d="M0 130
                               Q40 55 80 85
                               T150 48
                               T210 52
                               T270 12"
                            stroke="#d5ffbb"
                            stroke-width="5"
                            stroke-linecap="round"
                            fill="none"/>

                        <circle cx="270" cy="12"
                            r="7" fill="#ffffff"/>

                    </svg>

                `;

                card.appendChild(graphic);

            }

        });


    /* FINANCIAL PANELS */

    app.querySelectorAll(".panel")
        .forEach(panel => {

            panel.classList.add("premium-report-panel");

        });


    /* TRANSACTION TABLES */

    app.querySelectorAll("tbody tr")
        .forEach(row => {

            row.classList.add("report-transaction-row");

        });

}


/* CONNECT WITH EXISTING RENDER */

const renderBefore46 = render;

render = function() {

    renderBefore46();

    enhanceReportsDesign();

};
/* =========================================
   GYM OS 4.7 — PREMIUM NOTIFICATIONS
   ========================================= */

function enhanceNotificationsDesign() {

    const app = document.getElementById("app");

    if (!app) return;

    const isNotifications = page === "Notifications";

    app.classList.toggle(
        "premium-notifications",
        isNotifications
    );

    if (!isNotifications) return;


    /* NOTIFICATION ICONS */

    const notificationIcons = {

        clock: `
            <circle cx="12" cy="12" r="9"/>
            <path d="M12 6v6l4 2"/>
        `,

        renewal: `
            <path d="M20 7v5h-5"/>
            <path d="M4 17v-5h5"/>
            <path d="M5 8a8 8 0 0 1 15 4"/>
            <path d="M19 16a8 8 0 0 1-15-4"/>
        `,

        hourglass: `
            <path d="M6 3h12M6 21h12"/>
            <path d="M7 3v4l5 5-5 5v4"/>
            <path d="M17 3v4l-5 5 5 5v4"/>
        `

    };


    /* STATISTICS CARDS */

    app.querySelectorAll(".stats > *")
        .forEach((card, index) => {

            if (card.querySelector(".nt-stat-icon")) {
                return;
            }

            const icon = document.createElement("div");

            icon.className = "nt-stat-icon";

            icon.innerHTML = `

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    ${index === 0
                        ? notificationIcons.clock
                        : notificationIcons.renewal}

                </svg>

            `;

            card.prepend(icon);

        });


    /* NOTIFICATION PANELS */

    app.querySelectorAll(".panel")
        .forEach(panel => {

            const heading = panel.querySelector(
                "h2, h3, h4"
            );

            if (!heading) return;

            const label = heading.textContent
                .toLowerCase();

            const expired = label.includes("expired");

            const expiring = label.includes("expiring");

            if (!expired && !expiring) return;

            panel.classList.add("nt-panel");

            panel.classList.toggle(
                "nt-expired",
                expired
            );

            panel.classList.toggle(
                "nt-expiring",
                expiring
            );


            /* PANEL HEADING ICON */

            if (!heading.querySelector(".nt-heading-icon")) {

                const icon = document.createElement("span");

                icon.className = "nt-heading-icon";

                icon.innerHTML = `

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round">

                        ${expired
                            ? notificationIcons.clock
                            : notificationIcons.hourglass}

                    </svg>

                `;

                heading.prepend(icon);

            }


            /* EMPTY STATE ILLUSTRATION */

            const emptyMessage = Array.from(
                panel.querySelectorAll("p, .empty, .muted")
            ).find(element => {

                return /^no\b.*\b(expiring|expired|memberships)\b/i
                    .test(element.textContent.trim());

            });

            if (
                emptyMessage &&
                !panel.querySelector(".nt-empty-art")
            ) {

                const illustration =
                    document.createElement("div");

                illustration.className = "nt-empty-art";

                illustration.setAttribute(
                    "aria-hidden",
                    "true"
                );

                illustration.innerHTML = `

                    <svg viewBox="0 0 150 120"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="5"
                        stroke-linecap="round"
                        stroke-linejoin="round">

                        <ellipse cx="75" cy="105"
                            rx="65" ry="10"
                            fill="currentColor"
                            opacity=".08"
                            stroke="none"/>

                        <rect x="25" y="20"
                            width="88" height="82"
                            rx="13"
                            fill="currentColor"
                            fill-opacity=".06"/>

                        <path d="M25 43h88"/>

                        <path d="M45 12v18M92 12v18"/>

                        <g fill="currentColor"
                            stroke="none"
                            opacity=".65">

                            <rect x="42" y="56"
                                width="10" height="10" rx="2"/>

                            <rect x="64" y="56"
                                width="10" height="10" rx="2"/>

                            <rect x="42" y="77"
                                width="10" height="10" rx="2"/>

                            <rect x="64" y="77"
                                width="10" height="10" rx="2"/>

                        </g>

                        ${expired ? `

                            <path d="M97 75l30 30
                                     M127 75l-30 30"
                                stroke="#d94750"
                                stroke-width="8"/>

                        ` : `

                            <circle cx="111" cy="87"
                                r="24" fill="#ffffff"/>

                            <path d="M111 73v14l11 6"/>

                        `}

                    </svg>

                `;

                emptyMessage.before(illustration);

                emptyMessage.classList.add(
                    "nt-empty-message"
                );

            }

        });

}


/* CONNECT WITH EXISTING RENDER */

const renderBefore47 = render;

render = function() {

    renderBefore47();

    enhanceNotificationsDesign();

};
/* =========================================
   GYM OS 4.8 — PREMIUM SETTINGS
   ========================================= */

function enhanceSettingsDesign() {

    const app = document.getElementById("app");

    if (!app) return;

    app.classList.toggle(
        "premium-settings",
        page === "Settings"
    );

    if (page !== "Settings") return;

    if (typeof ownerProfile === "undefined") return;


    /* OWNER PROFILE CARD */

    if (!app.querySelector(".ps-owner-card")) {

        const name = ownerProfile.name || "Owner";

        const gym = ownerProfile.gymName || "Gym owner";

        const profile = document.createElement("div");

        profile.className = "ps-owner-card";

        profile.innerHTML = `

            <div class="ps-avatar">
                ${esc(name.charAt(0).toUpperCase())}
            </div>

            <div class="ps-owner-info">

                <h2>${esc(name)}</h2>

                <p>${esc(gym)}</p>

            </div>

            <span class="ps-active">
                ● Active
            </span>

        `;

        const firstPanel = app.querySelector(".panel");

        if (firstPanel) {

            const container = firstPanel.closest(
                ".settings-grid"
            ) || firstPanel;

            container.before(profile);

        } else {

            app.append(profile);

        }

    }


    /* SETTINGS ICONS */

    const icons = {

        data: `
            <path d="M12 16V4m-5 5 5-5 5 5"/>
            <path d="M4 15v5h16v-5"/>
        `,

        user: `
            <circle cx="12" cy="7" r="4"/>
            <path d="M4 21v-3a8 8 0 0 1 16 0v3"/>
        `,

        payment: `
            <rect x="3" y="5" width="18" height="14" rx="3"/>
            <path d="M3 10h18M7 15h4"/>
        `,

        account: `
            <path d="M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/>
            <path d="m8 12 3 3 5-6"/>
        `

    };


    /* SETTINGS PANELS */

    app.querySelectorAll(".panel").forEach(panel => {

        const heading = panel.querySelector(
            "h2, h3, h4"
        );

        if (!heading) return;

        if (heading.querySelector(".ps-heading-icon")) {
            return;
        }

        const title = heading.textContent.toLowerCase();

        let type = "";

        if (/data|backup/.test(title)) {

            type = "data";

        } else if (title.includes("profile")) {

            type = "user";

        } else if (title.includes("payment")) {

            type = "payment";

        } else if (title.includes("account")) {

            type = "account";

        }

        if (!type) return;

        panel.classList.add("ps-panel", "ps-" + type);

        const icon = document.createElement("span");

        icon.className = "ps-heading-icon";

        icon.innerHTML = `

            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round">

                ${icons[type]}

            </svg>

        `;

        heading.prepend(icon);

    });


    /* EXISTING QR PREVIEW */

    const qr = app.querySelector(".profileQR");

    if (qr && !qr.closest(".ps-qr-preview")) {

        const wrapper = document.createElement("div");

        wrapper.className = "ps-qr-preview";

        const info = document.createElement("div");

        info.innerHTML = `

            <strong>Your UPI QR Code</strong>

            <p>Scan to make payments</p>

        `;

        qr.before(wrapper);

        wrapper.append(info, qr);

    }


    /* SIGN OUT BUTTON */

    const signout = app.querySelector("#signout");

    if (signout) {

        signout.classList.add("ps-signout");

    }

}


/* CONNECT TO EXISTING RENDER */

const renderBefore48 = render;

render = function() {

    renderBefore48();

    enhanceSettingsDesign();

};
/* =====================================================
   GYM OS 6.2 — SECURE SETTINGS SESSION
   ===================================================== */

function captureSettingsSession() {

    if (
        !activeUID ||
        firebaseAuth?.currentUser?.uid !== activeUID ||
        workspace.hidden ||
        busy
    ) {
        throw new Error("Account session is not ready.");
    }

    return {
        uid: activeUID,
        generation: sessionGeneration
    };

}

function isSettingsSessionValid(session) {

    return Boolean(
        session &&
        activeUID === session.uid &&
        firebaseAuth?.currentUser?.uid === session.uid &&
        sessionGeneration === session.generation &&
        !workspace.hidden
    );

}

async function secureProfileSave(session, next) {

    if (!isSettingsSessionValid(session) || busy) {
        return;
    }

    busy = true;
    workspace.inert = true;

    try {

        const updatedProfile = await profileAPI("PUT", next);

        if (!isSettingsSessionValid(session)) return;

        ownerProfile = updatedProfile;

        updateOwnerHeader();

        render();

        if (
    matchMedia("(max-width: 767px)").matches &&
    typeof window.gymProfilePopup === "function"
) {
    await window.gymProfilePopup(true);
} else {
    alert("Settings saved successfully.");
}

    } catch (error) {

        if (isSettingsSessionValid(session)) {
            alert(error.message);
        }

    } finally {

        busy = false;

        if (isSettingsSessionValid(session)) {
            workspace.inert = false;
        }

    }

}

/* =====================================================
   SECURE SETTINGS EVENT HANDLERS
   ===================================================== */

function bindSecureSettings() {

    if (page !== "Settings" || !activeUID) return;

    const profileForm = $("#profileForm");
    const qrSave = $("#qrSave");
    const qrRemove = $("#qrRemove");
    const restoreInput = $("#restore");

    // Bind handlers to the account that rendered Settings.

    const session = {
        uid: activeUID,
        generation: sessionGeneration
    };

    // OWNER PROFILE

   if (profileForm) {

    profileForm.onsubmit = async event => {

        event.preventDefault();

        if (!isSettingsSessionValid(session) || busy) return;

        const values = Object.fromEntries(
            new FormData(event.target)
        );

        const firstName = String(values.firstName || "").trim();
        const lastName = String(values.lastName || "").trim();

        const name = `${firstName} ${lastName}`.trim();

        const gymName = String(values.gymName || "").trim();
        const state = String(values.state || "").trim();
        const city = String(values.city || "").trim();
        const contact = String(values.contact || "").trim();

        if (!firstName || firstName.length > 40 || lastName.length > 39 || name.length > 80) {
            return alert("Enter valid name details.");
        }

        if (gymName.length > 100) {
            return alert("Gym name is too long.");
        }

        if (state.length > 60 || city.length > 60) {
            return alert("Invalid state or city.");
        }

        if (contact && !/^[6-9][0-9]{9}$/.test(contact)) {
            return alert("Enter a valid contact number.");
        }

        await secureProfileSave(session, {

            ...ownerProfile,

            firstName,
            lastName,
            name,
            gymName,
            state,
            city,
            contact

        });

    };

}

    // UPI QR UPLOAD

    if (qrSave) {

        qrSave.onclick = async () => {

            if (!isSettingsSessionValid(session) || busy) return;

            try {

                const file = $("#qrFile")?.files[0];

                if (!file) {
                    throw new Error("Select a QR image first.");
                }

                const allowedTypes = [
                    "image/png",
                    "image/jpeg",
                    "image/webp"
                ];

                if (
                    !allowedTypes.includes(file.type) ||
                    file.size > 5 * 1024 * 1024
                ) {
                    throw new Error(
                        "Choose a PNG, JPG or WEBP under 5 MB."
                    );
                }

                const bitmap = await createImageBitmap(file);

                if (!isSettingsSessionValid(session)) {
                    bitmap.close();
                    return;
                }

                const canvas = document.createElement("canvas");

                const scale = Math.min(
                    1,
                    700 / Math.max(bitmap.width, bitmap.height)
                );

                canvas.width = Math.max(
                    1,
                    Math.round(bitmap.width * scale)
                );

                canvas.height = Math.max(
                    1,
                    Math.round(bitmap.height * scale)
                );

                const ctx = canvas.getContext("2d");

                ctx.fillStyle = "#ffffff";

                ctx.fillRect(
                    0, 0,
                    canvas.width,
                    canvas.height
                );

                ctx.imageSmoothingEnabled = false;

                ctx.drawImage(
                    bitmap,
                    0, 0,
                    canvas.width,
                    canvas.height
                );

                bitmap.close();

                const qrImage = canvas.toDataURL("image/png");

                if (qrImage.length > 400000) {
                    throw new Error("Use a smaller cropped QR.");
                }

                if (!isSettingsSessionValid(session) || busy) return;

                await secureProfileSave(session, {

                    ...ownerProfile,
                    qrImage

                });

            } catch (error) {

                if (isSettingsSessionValid(session)) {
                    alert(error.message);
                }

            }

        };

    }

    // REMOVE UPI QR

    if (qrRemove) {

        qrRemove.onclick = async () => {

            if (!isSettingsSessionValid(session) || busy) return;

            if (!confirm("Remove your UPI QR code?")) return;

            if (!isSettingsSessionValid(session)) return;

            await secureProfileSave(session, {

                ...ownerProfile,
                qrImage: ""

            });

        };

    }

    // SECURE BACKUP RESTORE

    if (restoreInput) {

        restoreInput.onchange = event => {

            event.target.value = "";

            alert(
                "Backup restore is temporarily disabled " +
                "until account ownership validation is enabled."
            );

        };

    }

}

/* =====================================================
   ACCOUNT-SPECIFIC BACKUP EXPORT
   ===================================================== */

backup = function () {

    try {

        const session = captureSettingsSession();

        const backupData = {

            application: "GYM OS",

            backupVersion: 2,

            ownerUID: session.uid,

            gymName: ownerProfile.gymName || "",

            exportedAt: new Date().toISOString(),

            data: JSON.parse(JSON.stringify(db))

        };

        if (!isSettingsSessionValid(session)) return;

        const blob = new Blob(

            [JSON.stringify(backupData, null, 2)],

            { type: "application/json" }

        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download = `gymos-backup-${date()}.json`;

        link.click();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch (error) {

        alert(error.message);

    }

};
/* ACTIVATE GYM OS 6.2 */

const renderBeforeSecureSettings62 = render;

render = function () {

    renderBeforeSecureSettings62();

    if (page === "Settings") {

        bindSecureSettings();

    }

};
/* =====================================
   GYM OS — MEMBERS EXCEL REPORT
===================================== */

async function downloadMembersExcel() {

    if (
        !activeUID ||
        firebaseAuth?.currentUser?.uid !== activeUID ||
        workspace.hidden ||
        busy
    ) {
        return alert("Please wait until your account is ready.");
    }

    if (!db.members.length) {
        return alert("No members available to export.");
    }

    if (typeof ExcelJS === "undefined") {
        return alert("Excel library could not be loaded.");
    }

    const exportUID = activeUID;
    const exportGeneration = sessionGeneration;

    try {

        const workbook = new ExcelJS.Workbook();

        workbook.creator = "GYM OS";
        workbook.created = new Date();

        const sheet = workbook.addWorksheet("All Members");

        sheet.columns = [
            { key: "sr", width: 10 },
            { key: "id", width: 25 },
            { key: "name", width: 28 },
            { key: "phone", width: 18 },
            { key: "start", width: 18 },
            { key: "end", width: 18 },
            { key: "plan", width: 20 },
            { key: "fee", width: 18 },
            { key: "status", width: 18 },
            { key: "payment", width: 20 },
            { key: "method", width: 18 },
            { key: "paid", width: 18 }
        ];

        sheet.mergeCells("A1:L1");

        sheet.getCell("A1").value =
            `${ownerProfile.gymName || "GYM OS"} - Members Report`;

        sheet.getCell("A1").font = {
            bold: true,
            size: 20,
            color: { argb: "FFFFFFFF" }
        };

        sheet.getCell("A1").fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FF171717" }
        };

        sheet.getCell("A1").alignment = {
            vertical: "middle",
            horizontal: "center"
        };

        sheet.getRow(1).height = 42;

        sheet.mergeCells("A2:L2");

        sheet.getCell("A2").value =
            `Generated: ${date()} | Total Members: ${db.members.length}`;

        sheet.getRow(2).height = 24;

        sheet.getRow(4).values = [
            "S.No.",
            "Member ID",
            "Member Name",
            "Mobile Number",
            "Cycle Start Date",
            "Expiry Date",
            "Membership Plan",
            "Monthly Fee (INR)",
            "Membership Status",
            "Payment Status",
            "Payment Method",
            "Paid Amount (INR)"
        ];

        sheet.getRow(4).height = 30;

        sheet.getRow(4).eachCell(cell => {

            cell.font = {
                bold: true,
                color: { argb: "FFFFFFFF" }
            };

            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: "FF217346" }
            };

            cell.alignment = {
                vertical: "middle",
                horizontal: "center",
                wrapText: true
            };

        });

        db.members.forEach((m, index) => {

            const payment = currentPayment(m);

            const row = sheet.addRow({

                sr: index + 1,
                id: String(m.id || ""),
                name: String(m.name || ""),
                phone: String(m.phone || ""),
                start: String(m.start || ""),
                end: String(m.end || ""),
                plan: String(m.plan || ""),
                fee: Number(m.fee || 0),
                status: status(m),

                payment: payment
                    ? (paymentPaid(payment) ? "Paid" : "Unpaid")
                    : "Not Recorded",

                method: payment?.method || "-",

                paid: payment && paymentPaid(payment)
                    ? Number(payment.amount || 0)
                    : 0

            });

            row.height = 25;

            row.eachCell({ includeEmpty: true }, cell => {

                cell.fill = {
                    type: "pattern",
                    pattern: "solid",
                    fgColor: {
                        argb: index % 2 === 0
                            ? "FFF2F6F3"
                            : "FFFFFFFF"
                    }
                };

                cell.alignment = {
                    vertical: "middle"
                };

            });

            const statusColors = {
                Active: "FF16803C",
                Expiring: "FFB77900",
                Expired: "FFDC2626",
                Frozen: "FF2563EB"
            };

            row.getCell(9).font = {
                bold: true,
                color: {
                    argb: statusColors[status(m)] || "FF333333"
                }
            };

            row.getCell(10).font = {
                bold: true,
                color: {
                    argb: !payment
                        ? "FF777777"
                        : paymentPaid(payment)
                            ? "FF16803C"
                            : "FFDC2626"
                }
            };

        });

        sheet.getColumn(4).numFmt = "@";
        sheet.getColumn(8).numFmt = '"₹"#,##0.00';
        sheet.getColumn(12).numFmt = '"₹"#,##0.00';

        sheet.autoFilter = {
            from: "A4",
            to: `L${sheet.rowCount}`
        };

        sheet.views = [
            { state: "frozen", ySplit: 4 }
        ];

        const buffer = await workbook.xlsx.writeBuffer();

        if (
            activeUID !== exportUID ||
            firebaseAuth?.currentUser?.uid !== exportUID ||
            sessionGeneration !== exportGeneration ||
            workspace.hidden
        ) return;

        const blob = new Blob([buffer], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        });

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = `GYM-OS-Members-${date()}.xlsx`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch (error) {

        console.error("Excel export error:", error);
        alert("Unable to download report.");

    }

}
/* =========================================
   GYM OS — DESKTOP THEME SYSTEM
========================================= */

(function () {

    const desktopScreen = window.matchMedia(
        "(min-width: 768px)"
    );

    const desktopThemes = [
    {
        id: "default",
        name: "Light Mode",
        description: "Clean and minimal appearance"
    },
    {
        id: "black",
        name: "Black Mode",
        description: "Premium dark appearance"
    }
];

    function desktopThemeKey() {

        const uid = typeof firebaseAuth !== "undefined"
            ? firebaseAuth?.currentUser?.uid
            : null;

        return uid
            ? "gymos_desktop_theme_" + uid
            : "gymos_desktop_theme";
    }

    function getDesktopTheme() {

    try {

        const saved = localStorage.getItem(
            desktopThemeKey()
        );

        return saved === "black"
            ? "black"
            : "default";

    } catch {

        return "default";

    }

}

    function applyDesktopTheme(theme) {

    if (!desktopThemes.some(t => t.id === theme)) {
        theme = "default";
    }

    document.documentElement.dataset.desktopTheme =
        theme;

}
    function selectDesktopTheme(theme) {

        applyDesktopTheme(theme);

        try {

            localStorage.setItem(
                desktopThemeKey(),
                theme
            );

        } catch (error) {

            console.warn("Unable to save theme.", error);

        }

        document.querySelectorAll(
            "[data-desktop-theme-choice]"
        ).forEach(button => {

            const selected =
                button.dataset.desktopThemeChoice === theme;

            button.classList.toggle(
                "selected",
                selected
            );

            button.setAttribute(
                "aria-pressed",
                String(selected)
            );

        });

    }

    function addDesktopAppearance() {

        if (!desktopScreen.matches) return;

        if (page !== "Settings") return;

        if (
            document.getElementById(
                "desktopAppearance"
            )
        ) return;

        const panel = document.createElement("section");

        panel.id = "desktopAppearance";

        panel.className = "panel desktop-appearance";

        panel.innerHTML = `

            <div class="desktop-appearance-heading">

                <h2>Appearance</h2>

                <p>Personalise your desktop workspace.</p>

            </div>

            <div class="desktop-theme-grid">

                ${desktopThemes.map(theme => `

                    <button type="button"

                        class="desktop-theme-option
                        ${getDesktopTheme() === theme.id
                            ? "selected" : ""}"

                        data-desktop-theme-choice="${theme.id}"

                        aria-pressed="${getDesktopTheme() === theme.id}">

                        <div class="desktop-theme-preview
                            desktop-preview-${theme.id}">

                            <div class="dt-preview-sidebar">

                                <i></i>
                                <i></i>
                                <i></i>
                                <i></i>

                            </div>

                            <div class="dt-preview-content">

                                <div class="dt-preview-header"></div>

                                <div class="dt-preview-cards">

                                    <i></i>
                                    <i></i>
                                    <i></i>
                                    <i></i>
                                    <i></i>
                                    <i></i>

                                </div>

                                <div class="dt-preview-chart"></div>

                            </div>

                        </div>

                        <div class="desktop-theme-info">

                            <div>

                                <strong>${theme.name}</strong>

                                <small>${theme.description}</small>

                            </div>

                            <span class="desktop-theme-check"></span>

                        </div>

                    </button>

                `).join("")}

            </div>

        `;

        const app = document.getElementById("app");

        if (!app) return;

        app.prepend(panel);

        panel.querySelectorAll(
            "[data-desktop-theme-choice]"
        ).forEach(button => {

            button.onclick = () => {

                selectDesktopTheme(
                    button.dataset.desktopThemeChoice
                );

            };

        });

    }

    const previousDesktopThemeRender = render;

    render = function (...args) {

        const result =
            previousDesktopThemeRender.apply(this, args);

        applyDesktopTheme(getDesktopTheme());

        addDesktopAppearance();

        return result;

    };

    desktopScreen.addEventListener("change", () => {

        if (!desktopScreen.matches) {

            document.getElementById(
                "desktopAppearance"
            )?.remove();

            return;

        }

        applyDesktopTheme(getDesktopTheme());

        addDesktopAppearance();

    });

    applyDesktopTheme(getDesktopTheme());

})();
/* =====================================
   GYM OS — DESKTOP SETTINGS LAYOUT
===================================== */

(function () {

    const desktop = window.matchMedia(
        "(min-width: 768px)"
    );

    const openedSettings = new Set();

    const icons = {

        user: `<circle cx="12" cy="7" r="4"/>
               <path d="M4 21v-3a8 8 0 0 1 16 0v3"/>`,

        appearance: `<circle cx="12" cy="12" r="9"/>
                     <path d="M12 3v18"/>`,

        payment: `<rect x="3" y="5" width="18"
                        height="14" rx="3"/>
                  <path d="M3 10h18M7 15h4"/>`,

        reports: `<path d="M12 3v12m-5-5 5 5 5-5"/>
                  <path d="M4 16v5h16v-5"/>`

    };

    function desktopSettingsIcon(name) {

        return `
            <svg viewBox="0 0 24 24"
                width="23" height="23"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round">

                ${icons[name] || icons.user}

            </svg>
        `;
    }

    function arrangeDesktopSettings() {

        if (!desktop.matches) return;
        if (page !== "Settings") return;

        const app = document.getElementById("app");

        if (!app) return;

        if (app.querySelector("#desktopSettingsLayout")) {
            return;
        }

        const ownerCard = app.querySelector(
            ".ps-owner-card"
        );

        const profilePanel = app
            .querySelector("#profileForm")
            ?.closest(".panel");

        const appearancePanel = app.querySelector(
            "#desktopAppearance"
        );

        const paymentPanel = app
            .querySelector("#qrFile")
            ?.closest(".panel");

        const reportsPanel = (
            app.querySelector("#downloadMembersExcelBtn") ||
            app.querySelector("#restore")
        )?.closest(".panel");

        const accountPanel = app
            .querySelector("#signout")
            ?.closest(".panel");

        if (
            !profilePanel ||
            !appearancePanel ||
            !paymentPanel ||
            !reportsPanel ||
            !accountPanel
        ) return;


        const settings = [

            {
                key: "profile",
                title: "Owner Profile",
                description: "Personal and gym details",
                icon: "user",
                panel: profilePanel
            },

            {
                key: "appearance",
                title: "Appearance",
                description: "Personalise your desktop theme",
                icon: "appearance",
                panel: appearancePanel
            },

            {
                key: "payment",
                title: "Payment Settings",
                description: "Manage your UPI QR code",
                icon: "payment",
                panel: paymentPanel
            },

            {
                key: "reports",
                title: "Download Reports",
                description: "Export your gym records to Excel",
                icon: "reports",
                panel: reportsPanel
            }

        ];


        const layout = document.createElement("div");

        layout.id = "desktopSettingsLayout";


        /* OWNER SUMMARY */

        if (ownerCard) {

            layout.append(ownerCard);

        }


        /* PREFERENCES LABEL */

        const label = document.createElement("div");

        label.className = "ds-label";

        label.textContent = "Preferences";

        layout.append(label);


        /* SETTINGS OPTIONS */

        settings.forEach(item => {

            const details = document.createElement(
                "details"
            );

            details.className = "ds-option";

            details.dataset.setting = item.key;

            details.open = openedSettings.has(item.key);


            const summary = document.createElement(
                "summary"
            );

            summary.innerHTML = `

                <div class="ds-icon">
                    ${desktopSettingsIcon(item.icon)}
                </div>

                <div class="ds-option-text">

                    <strong>${item.title}</strong>

                    <small>${item.description}</small>

                </div>

                <svg class="ds-arrow"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2">

                    <path d="m6 9 6 6 6-6"/>

                </svg>

            `;


            const content = document.createElement("div");

            content.className = "ds-content";

            item.panel.classList.add("ds-inner-panel");

            content.append(item.panel);

            details.append(summary, content);

            layout.append(details);


            details.addEventListener("toggle", () => {

                if (!details.isConnected) return;

                if (details.open) {

                    openedSettings.add(item.key);

                } else {

                    openedSettings.delete(item.key);

                }

            });

        });


       /* INSTALL GYM OS APP CARD */

layout.insertAdjacentHTML(
    "beforeend",
    gymInstallCard()
);

/* SIGN OUT */

accountPanel.classList.add("ds-account");

layout.append(accountPanel);


        /* FOOTER */

        const footer = document.createElement("div");

        footer.className = "ds-footer";

        footer.innerHTML = `

            <strong>GYM OS</strong>

            <p>Gym Management System</p>

            <small>Your gym. Your workspace.</small>

        `;

        layout.append(footer);


        /* APPLY NEW LAYOUT */

        app.replaceChildren(layout);

    }


    const previousRender = render;

    render = function () {

        previousRender();

        arrangeDesktopSettings();

    };


    const settingsObserver = new MutationObserver(() => {

        arrangeDesktopSettings();

    });

    settingsObserver.observe(
        document.getElementById("workspace"),
        {
            childList: true,
            subtree: true
        }
    );


    arrangeDesktopSettings();

})();
/* =========================================
   GYM OS — DESKTOP FINANCIAL OVERVIEW
   DESKTOP ONLY
========================================= */

(function () {

    const desktop = window.matchMedia(
        "(min-width: 768px)"
    );

    const originalOverview = renderPremiumOverview;

    renderPremiumOverview = function (...args) {

        originalOverview.apply(this, args);

        if (!desktop.matches) return;

        const stats = document.querySelector(
            "#app .ov-stats"
        );

        if (!stats) return;

        const paid = db.payments.filter(paymentPaid);

        const revenue = sum(paid);

        const cash = sum(
            paid.filter(p => p.method === "Cash")
        );

        const upi = sum(
            paid.filter(p => p.method === "UPI")
        );

        const pending = db.payments
            .filter(p => !paymentPaid(p))
            .reduce(
                (total, p) =>
                    total + Number(p.dueAmount || 0),
                0
            );

        stats.classList.add("dt-finance-grid");

        stats.innerHTML = `

            ${overviewCard(
                "wallet",
                "Total Revenue",
                money(revenue),
                "All confirmed payments"
            )}

            ${overviewCard(
                "cash",
                "Cash Received",
                money(cash),
                "Cash payments"
            )}

            ${overviewCard(
                "receipt",
                "UPI Received",
                money(upi),
                "Online payments"
            )}

            ${overviewCard(
                "calendar",
                "Pending Fees",
                money(pending),
                "View unpaid members →"
            )}

        `;

        /* DESKTOP — FINANCIAL CARD NAVIGATION */

const financeActions = [

    {
        label: "Open Revenue Report",
        action: () => {
            go("Reports");
        }
    },

    {
        label: "Open Cash Payments",
        action: () => {
            paymentFilter = "Cash";
            go("Payments");
        }
    },

    {
        label: "Open UPI Payments",
        action: () => {
            paymentFilter = "UPI";
            go("Payments");
        }
    },

    {
        label: "Open Pending Fees",
        action: () => {
            paymentFilter = "Unpaid";
            go("Payments");
        }
    }

];

Array.from(stats.children).forEach((card, index) => {

    const config = financeActions[index];

    if (!config) return;

    card.classList.remove("dt-pending-card");
    card.classList.add("dt-finance-clickable");

    card.setAttribute("role", "button");
    card.setAttribute("aria-label", config.label);
    card.tabIndex = 0;

    card.insertAdjacentHTML("beforeend", `
        <span class="dt-finance-arrow">
            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round">

                <path d="m9 18 6-6-6-6"/>

            </svg>
        </span>
    `);

    card.onclick = () => {

        if (!desktop.matches) return;

        config.action();

    };

    card.onkeydown = e => {

        if (e.key === "Enter" || e.key === " ") {

            e.preventDefault();
            card.click();

        }

    };

});

        const heading = document.createElement("h2");

        heading.className = "dt-finance-heading";

        heading.textContent = "Financial Overview";

        stats.before(heading);

    };

})();
/* DESKTOP MEMBERS — COUNTING CARDS ONLY */

(function () {

    const originalMembers = renderPremiumMembers;

    renderPremiumMembers = function (...args) {

        originalMembers.apply(this, args);

        if (window.innerWidth < 768) return;

        const stats = document.querySelector(
            "#app .pm-stats"
        );

        if (!stats) return;

        const total = db.members.length;

        const inactive = db.members.filter(m => {

            const p = currentPayment(m);

            return days(m) <= 0 &&
                (!p || !paymentPaid(p));

        }).length;

        const active = total - inactive;

        stats.classList.add("dt-member-counts");

        stats.innerHTML = `

            ${overviewCard(
                "users",
                "Total Members",
                total,
                "Registered members"
            )}

            ${overviewCard(
                "crown",
                "Active Members",
                active,
                "Valid memberships"
            )}

            ${overviewCard(
                "calendar",
                "Inactive Members",
                inactive,
                "Days Expired and Unpaid"
            )}

        `;

    };

})();
/* =========================================
   DESKTOP PAYMENTS — TWO COUNTING CARDS
========================================= */

(function () {

    const originalPayments = renderPayments;

    renderPayments = function (...args) {

        originalPayments.apply(this, args);

        if (window.innerWidth < 768) return;

        const stats = document.querySelector(
            "#app .stats"
        );

        if (!stats) return;

        const paidMembers = db.members.filter(m => {

            const p = currentPayment(m);

            return p && paymentPaid(p);

        });

        const unpaidMembers = db.members.filter(m => {

            const p = currentPayment(m);

            return p && !paymentPaid(p);

        });

        const pendingFees = db.payments
            .filter(p => !paymentPaid(p))
            .reduce((total, p) => {

                return total + Number(p.dueAmount || 0);

            }, 0);

        stats.classList.add("dt-payment-counts");

        stats.innerHTML = `

            ${card(
                "Paid Members",
                paidMembers.length,
                "Recorded payments"
            )}

            ${card(
                "Unpaid Members",
                unpaidMembers.length,
                money(pendingFees) + " pending"
            )}

        `;

        enhancePaymentsDesign();

    };

})();
/* =========================================
   DESKTOP REPORTS — FOUR FINANCIAL CARDS
========================================= */

(function () {

    const originalReports = renderFinancialReports;

    renderFinancialReports = function (...args) {

        originalReports.apply(this, args);

        if (window.innerWidth < 768) return;

        const stats = document.querySelector(
            "#app .stats"
        );

        if (!stats) return;

        const cards = Array.from(stats.children);

        const requiredCards = [
            "total revenue",
            "cash received",
            "upi received",
            "pending fees"
        ];

        cards.forEach(item => {

            const content = item.textContent
                .trim()
                .toLowerCase();

            const keep = requiredCards.some(
                name => content.startsWith(name)
            );

            if (!keep) item.remove();

        });

        stats.classList.add("dt-report-counts");

        // Rename Pending Fees to Fees Pending

        const walker = document.createTreeWalker(
            stats,
            NodeFilter.SHOW_TEXT
        );

        let node;

        while (node = walker.nextNode()) {

            if (
                node.textContent.trim().toLowerCase()
                === "pending fees"
            ) {

                node.textContent = "Fees Pending";

            }

        }

    };

})();
/* =========================================
   DESKTOP NOTIFICATIONS — REMOVE TOP CARDS
========================================= */

(function () {

    const originalNotifications =
        renderExpiryNotifications;

    renderExpiryNotifications = function (...args) {

        originalNotifications.apply(this, args);

        if (window.innerWidth < 768) return;

        const stats = document.querySelector(
            "#app .stats"
        );

        if (stats) {
            stats.remove();
        }

        const firstPanel = document.querySelector(
            "#app .payment-panel"
        );

        if (firstPanel) {

            firstPanel.classList.add(
                "dt-notification-first"
            );

        }

    };

})();
/* =========================================
   DESKTOP SETTINGS — PREMIUM POPUPS
========================================= */

(function () {

    const desktop = window.matchMedia(
        "(min-width: 768px)"
    );

    function setupDesktopPopups() {

        if (!desktop.matches) return;

        const layout = document.getElementById(
            "desktopSettingsLayout"
        );

        if (!layout) return;

        layout.querySelectorAll(".ds-option")
            .forEach(option => {

                if (option.dataset.popupReady) return;

                const summary =
                    option.querySelector("summary");

                const content =
                    option.querySelector(".ds-content");

                if (!summary || !content) return;

                option.dataset.popupReady = "true";

                const title =
                    summary.querySelector("strong")
                    ?.textContent || "Settings";

                const popup =
                    document.createElement("dialog");

                popup.className = "dt-settings-popup";

                const heading =
                    document.createElement("div");

                heading.className =
                    "dt-popup-heading";

                const titleElement =
                    document.createElement("h2");

                titleElement.textContent = title;

                const close =
                    document.createElement("button");

                close.type = "button";

                close.className = "dt-popup-close";

                close.setAttribute(
                    "aria-label",
                    "Close popup"
                );

                close.innerHTML = "&times;";

                heading.append(titleElement, close);

                popup.append(heading, content);

                option.after(popup);

                option.open = false;

                summary.setAttribute(
                    "aria-haspopup",
                    "dialog"
                );

                popup.setAttribute(
                    "aria-label",
                    title
                );

                summary.addEventListener(
                    "click",
                    event => {

                        event.preventDefault();

                        if (!desktop.matches) return;

                        if (!popup.open) {

                            popup.showModal();

                            popup.scrollTop = 0;

                        }

                    }
                );

                close.addEventListener(
                    "click",
                    () => popup.close()
                );

                popup.addEventListener(
                    "click",
                    event => {

                        if (event.target !== popup) return;

                        const rect =
                            popup.getBoundingClientRect();

                        const outside =
                            event.clientX < rect.left ||
                            event.clientX > rect.right ||
                            event.clientY < rect.top ||
                            event.clientY > rect.bottom;

                        if (outside) popup.close();

                    }
                );

                popup.addEventListener(
                    "close",
                    () => {

                        if (summary.isConnected) {
                            summary.focus();
                        }

                    }
                );

            });

    }

    const observer = new MutationObserver(
        setupDesktopPopups
    );

    observer.observe(
        document.getElementById("app"),
        {
            childList: true,
            subtree: true
        }
    );

    desktop.addEventListener("change", event => {

        if (!event.matches) {

            document.querySelectorAll(
                ".dt-settings-popup[open]"
            ).forEach(popup => popup.close());

        } else {

            setupDesktopPopups();

        }

    });

    setupDesktopPopups();

})();
/* =========================================
   DESKTOP — MEMBERS OVERVIEW & ACTIVITY
========================================= */

(function () {

    const desktop = window.matchMedia(
        "(min-width: 768px)"
    );

    /* MEMBERS OVERVIEW */

    const oldOverview = renderPremiumOverview;

    renderPremiumOverview = function (...args) {

        oldOverview.apply(this, args);

        if (!desktop.matches) return;

        const panels = document.querySelector(
            "#app .ov-panels"
        );

        if (!panels) return;

        const total = db.members.length;

        const inactive = db.members.filter(m => {

            const p = currentPayment(m);

            return days(m) <= 0 &&
                (!p || !paymentPaid(p));

        }).length;

        const active = total - inactive;

        const section = document.createElement(
            "section"
        );

        section.className = "dt-members-overview";

        section.innerHTML = `

            <h2 class="dt-finance-heading">
                Members Overview
            </h2>

            <div class="ov-stats dt-overview-members">

                ${overviewCard(
                    "users",
                    "Total Members",
                    total,
                    "Registered members"
                )}

                ${overviewCard(
                    "crown",
                    "Active Members",
                    active,
                    "Valid memberships"
                )}

                ${overviewCard(
                    "calendar",
                    "Inactive Members",
                    inactive,
                    "Days Expired and Unpaid"
                )}

            </div>

        `;

        panels.replaceWith(section);

    };


    /* REPORTS — RECENT ACTIVITY */

    const oldReports = renderFinancialReports;

    renderFinancialReports = function (...args) {

        oldReports.apply(this, args);

        if (!desktop.matches) return;

        const heading = Array.from(
            document.querySelectorAll("#app h2")
        ).find(h =>
            h.textContent.trim().toLowerCase()
            === "confirmed transactions"
        );

        const panel = heading?.closest(".panel");

        if (!panel) return;


        /* CONFIRMED PAYMENT ACTIVITY */

        const payments = db.payments
            .filter(paymentPaid)
            .map(p => ({

                type: "payment",

                title: "Payment Received",

             name: paymentMember(p)?.name || "Member",
                date: p.date || "",

                method: p.method || "",

                value: "+ " + money(p.amount)

            }));


        /* NEW MEMBER ACTIVITY */

        const members = db.members.map(m => ({

            type: "member",

            title: "New Member Added",

            name: m.name,

            date: firstJoin(m) || "",

            method: "",

            value: "+ Member"

        }));


        /* LATEST ACTIVITY */

        const activities = [
            ...payments,
            ...members
        ]
        .filter(item =>
            String(item.date).startsWith(reportMonth)
        )
        .sort((a, b) =>
            String(b.date).localeCompare(
                String(a.date)
            )
        )
        .slice(0, 10);


        panel.classList.add("dt-activity-panel");

        panel.innerHTML = `

            <h2>Recent Activity</h2>

            <div class="dt-activity-list">

                ${activities.length
                    ? activities.map(item => `

                    <div class="dt-activity-row">

                        <div class="dt-activity-icon">

                            ${item.type === "payment"
                                ? "₹"
                                : gymIcon("users")
                            }

                        </div>

                        <div class="dt-activity-info">

                            <strong>
                                ${esc(item.title)}
                            </strong>

                            <small>

                                ${esc(item.name)}

                                ${item.method
                                    ? " · " + esc(item.method)
                                    : ""
                                }

                                · ${esc(item.date)}

                            </small>

                        </div>

                        <span class="dt-activity-value">

                            ${esc(item.value)}

                        </span>

                    </div>

                `).join("")

                : `<div class="dt-activity-empty">
                    No activity for this month.
                   </div>`

                }

            </div>

        `;

    };

})();
function paymentMember(p) {

    return member(p.memberId) || {

        id: p.memberId,
        name: p.memberName || "Deleted Member",
        phone: p.memberPhone || "",
        start: p.cycleStart || "",
        end: p.cycleEnd || "",
        deleted: true

    };

}
/* GYM OS — PWA REGISTRATION */

if ("serviceWorker" in navigator) {

    window.addEventListener("load", async () => {

        try {

            const registration =
                await navigator.serviceWorker.register("/sw.js");

            console.log(
                "GYM OS PWA registered:",
                registration.scope
            );

        } catch (error) {

            console.error(
                "PWA registration failed:",
                error
            );

        }

    });

}
/* ==========================================
   GYM OS — APP INSTALLATION
========================================== */

let gymInstallPrompt = null;

function isGymAppInstalled() {

    return window.matchMedia(
        "(display-mode: standalone)"
    ).matches || window.navigator.standalone === true;

}

window.addEventListener("beforeinstallprompt", (event) => {

    event.preventDefault();

    gymInstallPrompt = event;

});

window.addEventListener("appinstalled", () => {

    gymInstallPrompt = null;

    document.querySelectorAll(".gym-install-card")
        .forEach(card => card.hidden = true);

});

function gymInstallCard() {

    if (isGymAppInstalled()) return "";

    return `
        <div class="gym-install-card">

            <button type="button"
                    class="gym-install-button"
                    data-gym-install>

                Install App

            </button>

        </div>
    `;
}

async function installGymOS() {

    if (isGymAppInstalled()) return;

    if (gymInstallPrompt) {

        const prompt = gymInstallPrompt;
        gymInstallPrompt = null;

        try {

            await prompt.prompt();

            const result = await prompt.userChoice;

            console.log("Installation:", result.outcome);

        } catch (error) {

            console.error("Install error:", error);

            showGymInstallGuide();

        }

        return;
    }

    showGymInstallGuide();
}

document.addEventListener("click", (event) => {

    if (event.target.closest("[data-gym-install]")) {

        installGymOS();

    }

});
/* ==========================================
   EDIT MEMBER — SAVE CONFIRMATION
========================================== */

document.addEventListener("submit", function (e) {

    const form = e.target;

    if (form.id !== "form") return;

    const title = document
        .getElementById("modalTitle")
        ?.textContent.trim().toLowerCase();

    if (title !== "edit member") return;

    if (form.dataset.saveConfirmed === "yes") {
        delete form.dataset.saveConfirmed;
        return;
    }

    e.preventDefault();
    e.stopImmediatePropagation();

    if (document.getElementById("gmSaveConfirm")) return;

    const popup = document.createElement("dialog");

    popup.id = "gmSaveConfirm";

    popup.innerHTML = `
        <div class="gmsc-icon">
            <svg width="28" height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round">

                <path d="M19 21H5a2 2 0 0 1-2-2V5
                a2 2 0 0 1 2-2h12l4 4v12
                a2 2 0 0 1-2 2z"/>

                <path d="M7 3v6h10V3M7 21v-8h10v8"/>
            </svg>
        </div>

        <h3>Save Changes?</h3>

        <p>
            Are you sure you want to save the changes
            to this member's details?
        </p>

        <div class="gmsc-actions">

            <button type="button" id="gmscCancel">
                Cancel
            </button>

            <button type="button" id="gmscSave">
                Save Changes
            </button>

        </div>
    `;
    popup.classList.add("gym-smooth-popup");
    document.body.appendChild(popup);

    popup.addEventListener("close", () => {
        popup.remove();
    }, { once: true });

    popup.querySelector("#gmscCancel").onclick = () => {
        popup.close();
    };

    popup.querySelector("#gmscSave").onclick = () => {

        popup.close();

        if (!document.getElementById("modal")?.open) {
            return;
        }

        if (!form.reportValidity()) return;

        form.dataset.saveConfirmed = "yes";

        try {
            form.requestSubmit();
        } finally {
            delete form.dataset.saveConfirmed;
        }

    };

    popup.showModal();

}, true);
/* GYM OS — PREMIUM INSTALLATION GUIDE */

function showGymInstallGuide() {

    if (document.getElementById("gymInstallGuide")) return;

    const isIOS =
        /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
        (
            navigator.platform === "MacIntel" &&
            navigator.maxTouchPoints > 1
        );

    const popup = document.createElement("dialog");

    popup.id = "gymInstallGuide";

    popup.innerHTML = `

        <div class="gpi-header">

            <img src="/icon-192.png"
                 alt="GYM OS">

            <button type="button"
                    id="gpiClose"
                    aria-label="Close">
                &times;
            </button>

        </div>

        <h2>Install GYM OS</h2>

        <p class="gpi-description">
            Access your gym workspace directly
            from your home screen.
        </p>

        <div class="gpi-steps">

            <div class="gpi-step">
                <span>1</span>
                <div>
                    <strong>
                        ${isIOS ? "Open in Safari" : "Open in Chrome or Edge"}
                    </strong>
                    <small>
                        Open the GYM OS website.
                    </small>
                </div>
            </div>

            <div class="gpi-step">
                <span>2</span>
                <div>
                    <strong>
                        ${isIOS ? "Tap Share" : "Open browser menu"}
                    </strong>
                    <small>
                        ${isIOS
                            ? "Tap the Share button in Safari."
                            : "Tap the three-dot browser menu."}
                    </small>
                </div>
            </div>

            <div class="gpi-step">
                <span>3</span>
                <div>
                    <strong>Add to Home Screen</strong>
                    <small>
                        ${isIOS
                            ? "Select Add to Home Screen."
                            : "Select Install App or Add to Home Screen."}
                    </small>
                </div>
            </div>

            <div class="gpi-step">
                <span>4</span>
                <div>
                    <strong>Confirm installation</strong>
                    <small>
                        Tap Add or Install to continue.
                    </small>
                </div>
            </div>

        </div>

        <button type="button" id="gpiDone">
            Got it
        </button>

    `;

    document.body.appendChild(popup);

    popup.addEventListener("close", () => {
        popup.remove();
    });

    popup.querySelector("#gpiClose").onclick =
        () => popup.close();

    popup.querySelector("#gpiDone").onclick =
        () => popup.close();

    popup.showModal();

}
/* ==========================================
   GYM OS — PERSISTENT ROLE SELECTION
========================================== */

(function () {

    const ROLE_KEY = "gymos_entry_role";
    const CODE_KEY = "gymos_pending_gym_code";

    const gate =
        document.getElementById("gate");

    const roles =
        document.getElementById("gymRoleSelection");

    const trainer =
        document.getElementById("gymTrainerEntry");

    const authBack =
        document.getElementById("grsAuthBack");

    const ownerButton =
        document.getElementById("grsOwner");

    const trainerButton =
        document.getElementById("grsTrainer");

    const joinForm =
        document.getElementById("grsJoinForm");

    const codeInput =
        document.getElementById("grsGymCode");

    const message =
        document.getElementById("grsMessage");

    if (
        !gate ||
        !roles ||
        !trainer ||
        !authBack ||
        !ownerButton ||
        !trainerButton ||
        !joinForm ||
        !codeInput ||
        !message
    ) return;

    /* GET SAVED ROLE */

    function getSavedRole() {

        const role =
            localStorage.getItem(ROLE_KEY);

        return ["owner", "trainer"].includes(role)
            ? role
            : null;

    }

    /* SCREEN MANAGEMENT */

    function showRoleScreen(view) {

        gate.dataset.grsView = view;

        roles.hidden = view !== "roles";

        trainer.hidden = view !== "trainer";

        authBack.hidden = view !== "owner";

        message.textContent = "";

    }

    /* RESTORE SAVED ROLE */

    function restoreSavedRole() {

        const savedRole = getSavedRole();

        if (savedRole === "owner") {

            showRoleScreen("owner");

        } else if (savedRole === "trainer") {

            showRoleScreen("trainer");

            codeInput.value =
                localStorage.getItem(CODE_KEY) || "";

        } else {

            showRoleScreen("roles");

        }

    }

    /* OWNER SELECTION */

    ownerButton.onclick = function () {

        localStorage.setItem(
            ROLE_KEY,
            "owner"
        );

        localStorage.removeItem(CODE_KEY);

        showRoleScreen("owner");

    };

    /* TRAINER SELECTION */

    trainerButton.onclick = function () {

        localStorage.setItem(
            ROLE_KEY,
            "trainer"
        );

        showRoleScreen("trainer");

        codeInput.value =
            localStorage.getItem(CODE_KEY) || "";

    };

    /* MANUAL ROLE CHANGE */

    /* SECURE MANUAL ROLE CHANGE */

async function changeRole() {

    if (
        typeof window.secureGymRoleChange
        !== "function"
    ) return;

    const changed =
        await window.secureGymRoleChange();

    if (!changed) return;

    codeInput.value = "";

    showRoleScreen("roles");

}

    document
        .querySelectorAll("[data-grs-back]")
        .forEach(button => {

            button.onclick = changeRole;

        });

    /* GYM CODE INPUT */

    codeInput.addEventListener("input", () => {

        codeInput.value =
            codeInput.value.toUpperCase();

    });

   /* TRAINER JOIN FORM */

joinForm.onsubmit = async function (event) {

    event.preventDefault();

    const code = codeInput.value
        .trim()
        .toUpperCase();

    if (!/^GYM-[A-F0-9]{8}$/.test(code)) {

        message.textContent =
            "Enter a valid Gym ID.";

        return;

    }

    const button = joinForm.querySelector(
        'button[type="submit"]'
    );

    if (button) button.disabled = true;

    message.textContent = "Verifying Gym ID...";

    try {

        const response = await fetch(
            "/api/trainer/verify-gym",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ code })
            }
        );

        const result = await response.json();

        if (!response.ok || !result.found) {

            throw new Error(
                result.message ||
                "Gym not found. Check your Gym ID."
            );

        }

        if (
            getSavedRole() !== "trainer" ||
            gate.dataset.grsView !== "trainer"
        ) return;

        localStorage.setItem(
            ROLE_KEY,
            "trainer"
        );

        localStorage.setItem(
            CODE_KEY,
            code
        );

        showRoleScreen("owner");

        showAuthView("login");

    } catch (error) {

        message.textContent = error.message;

    } finally {

        if (button) button.disabled = false;

    }

};

    /* RESTORE ROLE AFTER REFRESH */

    restoreSavedRole();

    /* RESTORE ROLE WHEN AUTH SCREEN REOPENS */

    new MutationObserver(() => {

        if (!gate.hidden) {

            restoreSavedRole();

        }

    }).observe(gate, {

        attributes: true,

        attributeFilter: ["hidden"]

    });

})();
/* =====================================================
   GYM OS — RENEWAL PAYMENT PENDING POPUP
===================================================== */

function showRenewalPaymentPending() {

    if (document.getElementById("grpPendingDialog")) {
        return;
    }

    const previousFocus = document.activeElement;

    const popup = document.createElement("dialog");

    popup.id = "grpPendingDialog";

    popup.setAttribute(
        "aria-labelledby",
        "grpPendingTitle"
    );

    popup.innerHTML = `

        <div class="grp-pending-card">

            <button type="button"
                class="grp-pending-close"
                aria-label="Close">

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round">

                    <path d="M6 6l12 12M18 6L6 18"/>

                </svg>

            </button>

            <div class="grp-pending-icon">

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    <rect x="3" y="5"
                        width="18" height="14" rx="3"/>

                    <path d="M21 10h-6a2 2 0 0 0 0 4h6"/>

                    <path d="M15 12h.1"/>

                </svg>

            </div>

            <h2 id="grpPendingTitle">
                Payment Pending
            </h2>

            <p class="grp-pending-description">

                Please clear the current membership
                payment first.

            </p>

            <div class="grp-pending-status">

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8">

                    <circle cx="12" cy="12" r="9"/>

                    <path d="M12 7v6M12 16v1"/>

                </svg>

                <span>Membership Payment Due</span>

            </div>

            <button type="button"
                class="grp-pending-confirm">

                Understood

            </button>

        </div>

    `;

    document.body.appendChild(popup);

    const previousOverflow =
        document.body.style.overflow;

    popup.addEventListener("close", () => {

        popup.remove();

        document.body.style.overflow =
            previousOverflow;

        if (previousFocus?.isConnected) {
            previousFocus.focus();
        }

    }, { once: true });

    popup.querySelector(".grp-pending-close")
        .onclick = () => popup.close();

    popup.querySelector(".grp-pending-confirm")
        .onclick = () => popup.close();

    popup.showModal();

    document.body.style.overflow = "hidden";

}
/* =========================================
   GYM OS — DESKTOP MEMBERS GLASS DESIGN
   DESIGN 02 — CLICKABLE SUMMARY PAGES
   DESKTOP ONLY
========================================= */

(function () {

    const desktop = window.matchMedia(
        "(min-width: 768px)"
    );

    const originalMembers = renderPremiumMembers;

    let section = "Main";
    let selectedTab = "Active";
    let search = "";
    let currentPage = 1;

    const pageSize = 10;

    function memberState(m) {

        return ["Active", "Expiring"].includes(status(m))
            ? "Active"
            : "Inactive";

    }

    function getMembers(type) {

        return db.members.filter(m => {

            if (type === "Total") return true;

            if (type === "Expiring") {
                return status(m) === "Expiring";
            }

            return memberState(m) === type;

        }).sort((a, b) =>

            String(a.name || "").trim().localeCompare(
                String(b.name || "").trim(),
                "en",
                { sensitivity: "base" }
            )

        );

    }

    const titles = {
        Total: "Total Members",
        Active: "Active Members",
        Inactive: "Inactive Members",
        Expiring: "Expiring Soon"
    };

    const icons = {
        Total: "users",
        Active: "crown",
        Inactive: "calendar",
        Expiring: "refresh"
    };

    const descriptions = {
        Total: "Registered members",
        Active: "Valid memberships",
        Inactive: "Inactive memberships",
        Expiring: "Within 2 days"
    };

    function summaryCard(type) {

        return `
            <button type="button"
                class="dtm-summary-card"
                data-dtm-section="${type}">

                <div class="dtm-summary-icon">
                    ${gymIcon(icons[type])}
                </div>

                <div class="dtm-summary-info">
                    <span>${titles[type]}</span>
                    <strong>${getMembers(type).length}</strong>
                    <small>${descriptions[type]}</small>
                </div>

                <span class="dtm-arrow">›</span>

            </button>
        `;

    }

    function renderTable() {

        const container =
            document.getElementById("dtmTable");

        if (!container) return;

        const type = section === "Main"
            ? selectedTab
            : section;

        const records = getMembers(type).filter(m =>

            `${m.name} ${m.phone} ${m.id}`
                .toLowerCase()
                .includes(search.toLowerCase().trim())

        );

        const totalPages = Math.max(
            1,
            Math.ceil(records.length / pageSize)
        );

        currentPage = Math.min(currentPage, totalPages);

        const offset = (currentPage - 1) * pageSize;

        const visible = records.slice(
            offset,
            offset + pageSize
        );

        container.innerHTML = `

            <div class="dtm-table-scroll">

                <table class="dtm-table">

                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Member Name</th>
                            <th>Mobile</th>
                            <th>Joining</th>
                            <th>Expiry</th>
                            <th>Remaining</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>

                        ${visible.map((m, index) => {

                            const state = memberState(m);

                            return `
                                <tr>

                                    <td>
                                        ${String(offset + index + 1)
                                            .padStart(2, "0")}
                                    </td>

                                    <td class="dtm-name">
                                        ${esc(m.name)}
                                    </td>

                                    <td>${esc(m.phone)}</td>

                                    <td>${esc(m.start || "—")}</td>

                                    <td>${esc(m.end || "—")}</td>

                                    <td>
                                        ${Math.max(0, days(m))} days
                                    </td>

                                    <td>
                                        <span class="dtm-status
                                            ${state.toLowerCase()}">

                                            <i></i>
                                            ${state}

                                        </span>
                                    </td>

                                    <td>
                                        <div class="dtm-actions">

                                            <button type="button"
                                                data-dtm-view="${esc(m.id)}">
                                                View
                                            </button>

                                            <button type="button"
                                                data-dtm-edit="${esc(m.id)}">
                                                Edit
                                            </button>

                                        </div>
                                    </td>

                                </tr>
                            `;

                        }).join("")}

                    </tbody>

                </table>

                ${!records.length ? `
                    <div class="dtm-empty">

                        ${gymIcon("users")}

                        <h3>No members found</h3>

                        <p>No records available in this section.</p>

                    </div>
                ` : ""}

            </div>

            <div class="dtm-table-footer">

                <span>
                    Showing ${records.length ? offset + 1 : 0}
                    – ${Math.min(offset + pageSize, records.length)}
                    of ${records.length} members
                </span>

                <div class="dtm-pagination">

                    <button id="dtmPrev"
                        ${currentPage === 1 ? "disabled" : ""}>
                        ‹
                    </button>

                    <span>${currentPage} / ${totalPages}</span>

                    <button id="dtmNext"
                        ${currentPage === totalPages ? "disabled" : ""}>
                        ›
                    </button>

                </div>

            </div>

        `;

        container.querySelectorAll("[data-dtm-edit]")
            .forEach(button => {

                button.onclick = () => {

                    editMember(button.dataset.dtmEdit);

                };

            });

        container.querySelectorAll("[data-dtm-view]")
            .forEach(button => {

                button.onclick = () => {

                    const m = db.members.find(
                        item => String(item.id) === button.dataset.dtmView
                    );

                    if (m) openDetails(m);

                };

            });

        document.getElementById("dtmPrev").onclick = () => {

            if (currentPage > 1) {
                currentPage--;
                renderTable();
            }

        };

        document.getElementById("dtmNext").onclick = () => {

            if (currentPage < totalPages) {
                currentPage++;
                renderTable();
            }

        };

    }

    function openDetails(m) {

        const dialog = document.createElement("dialog");

        dialog.className = "dtm-detail-dialog";

        dialog.innerHTML = `

            <div class="dtm-detail-heading">

                <h2>Member Details</h2>

                <button type="button" data-close>×</button>

            </div>

            <h2>${esc(m.name)}</h2>

            <div class="dtm-detail-grid">

                <div>
                    <small>Mobile Number</small>
                    <strong>${esc(m.phone)}</strong>
                </div>

                <div>
                    <small>Membership Status</small>
                    <strong>${memberState(m)}</strong>
                </div>

                <div>
                    <small>Joining Date</small>
                    <strong>${esc(m.start || "—")}</strong>
                </div>

                <div>
                    <small>Expiry Date</small>
                    <strong>${esc(m.end || "—")}</strong>
                </div>

                <div>
                    <small>Monthly Fee</small>
                    <strong>${money(Number(m.fee || 0))}</strong>
                </div>

                <div>
                    <small>Remaining Days</small>
                    <strong>${Math.max(0, days(m))} days</strong>
                </div>

            </div>

            <button type="button"
                class="dtm-primary"
                data-edit>
                Edit Member
            </button>

        `;

        document.body.appendChild(dialog);

        dialog.addEventListener("close", () => dialog.remove());

        dialog.querySelector("[data-close]").onclick = () => {

            dialog.close();

        };

        dialog.querySelector("[data-edit]").onclick = () => {

            dialog.close();

            editMember(m.id);

        };

        dialog.showModal();

    }

    function renderDesktopMembers() {

        if (!desktop.matches || page !== "Members") return;

        const app = document.getElementById("app");

        if (!app) return;

        const main = section === "Main";

        app.innerHTML = `

            <div class="dtm-page">

                <div class="dtm-heading">

                    <div>

                        ${!main ? `
                            <button type="button"
                                id="dtmBack"
                                class="dtm-back">
                                ‹ Back
                            </button>
                        ` : ""}

                        <h1>
                            ${main ? "Members" : titles[section]}
                        </h1>

                        <p>
                            ${main
                                ? "Manage your gym members, memberships and status."
                                : descriptions[section]}
                        </p>

                    </div>

                    <button type="button"
                        class="dtm-primary"
                        id="dtmAdd">

                        + Add New Member

                    </button>

                </div>

                ${main ? `

                    <div class="dtm-tabs">

                        ${["Active", "Inactive"].map(type => `

                            <button type="button"
                                data-dtm-tab="${type}"
                                class="${selectedTab === type
                                    ? "selected" : ""}">

                                ${gymIcon(icons[type])}

                                ${titles[type]}
                                (${getMembers(type).length})

                            </button>

                        `).join("")}

                    </div>

                    <div class="dtm-summary-grid">

                        ${["Total", "Active", "Inactive", "Expiring"]
                            .map(summaryCard).join("")}

                    </div>

                ` : ""}

                <div class="dtm-toolbar">

                    <div class="dtm-search">

                        ${gymIcon("search")}

                        <input id="dtmSearch"
                            placeholder="Search name, mobile or ID..."
                            value="${esc(search)}"
                            autocomplete="off">

                    </div>

                    <div class="dtm-sort">
                        Sort: A – Z
                    </div>

                </div>

                <div id="dtmTable"
                    class="dtm-table-panel">
                </div>

            </div>

        `;

        app.querySelectorAll("[data-dtm-section]")
            .forEach(button => {

                button.onclick = () => {

                    section = button.dataset.dtmSection;

                    search = "";
                    currentPage = 1;

                    renderDesktopMembers();

                };

            });

        app.querySelectorAll("[data-dtm-tab]")
            .forEach(button => {

                button.onclick = () => {

                    selectedTab = button.dataset.dtmTab;

                    search = "";
                    currentPage = 1;

                    renderDesktopMembers();

                };

            });

        const back = document.getElementById("dtmBack");

        if (back) {

            back.onclick = () => {

                section = "Main";

                search = "";
                currentPage = 1;

                renderDesktopMembers();

            };

        }

        document.getElementById("dtmAdd").onclick = () => {

            editMember();

        };

        document.getElementById("dtmSearch").oninput = e => {

            search = e.target.value;
            currentPage = 1;

            renderTable();

        };

        renderTable();

    }

    renderPremiumMembers = function (...args) {

        if (!desktop.matches) {

            return originalMembers.apply(this, args);

        }

        renderDesktopMembers();

    };

    const originalGo = go;

    go = function (...args) {

        if (desktop.matches) {

            section = "Main";
            selectedTab = "Active";
            search = "";
            currentPage = 1;

        }

        return originalGo.apply(this, args);

    };

    if (desktop.matches && page === "Members") {

        renderDesktopMembers();

    }

})();
/* =========================================
   GYM OS — DESKTOP ADD MEMBER DESIGN
========================================= */

(function () {

    const dialog = document.getElementById("modal");

    if (!dialog) return;

    function upgradeAddMember() {

        if (!window.matchMedia(
            "(min-width: 768px)"
        ).matches) return;

        if (!dialog.open) return;

        const title = document.getElementById("modalTitle");
        const fields = document.getElementById("fields");

        if (!title || !fields) return;

        if (!/^(Register new member|Add New Member)$/i
            .test(title.textContent.trim())) return;

        if (dialog.classList.contains(
            "dt-add-member-premium"
        )) return;

        dialog.classList.add("dt-add-member-premium");

        /* HEADER DESIGN */

        title.innerHTML = `
            <div class="dtam-header">
                <div class="dtam-header-icon">
                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round">
                        <circle cx="9" cy="7" r="4"/>
                        <path d="M2 21v-3a7 7 0 0 1 14 0v3"/>
                        <path d="M19 8v6M16 11h6"/>
                    </svg>
                </div>

                <div class="dtam-heading">
                    <strong>Add New Member</strong>
                    <small>Register a new gym membership</small>
                </div>
            </div>
        `;

        /* INPUT ICONS AND PLACEHOLDERS */

        const config = {

            name: {
                placeholder: "Enter member's full name",
                icon: `
                    <circle cx="12" cy="7" r="4"/>
                    <path d="M4 21v-2a8 8 0 0 1 16 0v2"/>
                `
            },

            phone: {
                placeholder: "Enter 10-digit mobile number",
                icon: `
                    <rect x="6" y="2" width="12"
                        height="20" rx="3"/>
                    <path d="M10 18h4"/>
                `
            },

            fee: {
                placeholder: "Enter membership fee",
                icon: `
                    <path d="M5 4h14M5 9h14
                    M7 4c10 0 10 10 0 10H5l12 8"/>
                `
            }

        };

        Object.entries(config).forEach(([name, data]) => {

            const input = fields.querySelector(
                `input[name="${name}"]`
            );

            if (!input) return;

            input.placeholder = data.placeholder;

            const wrapper = document.createElement("div");

            wrapper.className = "dtam-input-wrapper";

            input.before(wrapper);

            const icon = document.createElement("span");

            icon.className = "dtam-input-icon";

            icon.innerHTML = `
                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linecap="round"
                    stroke-linejoin="round">
                    ${data.icon}
                </svg>
            `;

            wrapper.append(icon, input);

        });

        /* MEMBERSHIP DETAILS HEADING */

        const info = fields.querySelector(".membership-info");

        if (info) {

            const heading = document.createElement("div");

            heading.className = "dtam-info-heading";

            heading.innerHTML = `
                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round">
                    <rect x="3" y="5" width="18"
                        height="16" rx="3"/>
                    <path d="M7 2v6M17 2v6M3 11h18"/>
                </svg>

                <span>Membership details</span>
            `;

            info.prepend(heading);

        }

        /* SAVE BUTTON */

        const saveButton = dialog.querySelector(
            'button[type="submit"]'
        );

        if (saveButton) {

            saveButton.innerHTML = `
                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round">
                    <circle cx="12" cy="12" r="9"/>
                    <path d="m8 12 3 3 5-6"/>
                </svg>

                <span>Save Details</span>
            `;

        }

    }

    const observer = new MutationObserver(() => {

        if (dialog.open) {

            upgradeAddMember();

        } else {

            dialog.classList.remove(
                "dt-add-member-premium"
            );

        }

    });

    observer.observe(dialog, {
        attributes: true,
        attributeFilter: ["open"]
    });

    upgradeAddMember();

})();
/* =========================================
   GYM OS — DESKTOP CUSTOM JOINING CALENDAR
========================================= */

(function () {

    const dialog = document.getElementById("modal");

    if (!dialog) return;

    function setupJoiningCalendar() {

        if (!window.matchMedia(
            "(min-width: 768px)"
        ).matches) return;

        if (!dialog.open) return;

        if (!dialog.classList.contains(
            "dt-add-member-premium"
        )) return;

        const fields = dialog.querySelector("#fields");

        if (!fields) return;

        const info = fields.querySelector(
            ".membership-info"
        );

        if (!info) return;

        if (info.querySelector(".dtcal-trigger")) return;

        const rows = Array.from(info.children);

        const joiningRow = rows.find(row =>
            /^Joining date/i.test(row.textContent.trim())
        );

        const expiryRow = rows.find(row =>
            /^Expiry date/i.test(row.textContent.trim())
        );

        if (!joiningRow || !expiryRow) return;

        let selected = date();

        let current = new Date(
            selected + "T00:00:00Z"
        );

        let year = current.getUTCFullYear();
        let month = current.getUTCMonth();

        /* SUBMIT SELECTED DATE WITH FORM */

        let hidden = fields.querySelector(
            'input[name="start"]'
        );

        if (!hidden) {

            hidden = document.createElement("input");

            hidden.type = "hidden";
            hidden.name = "start";

            fields.appendChild(hidden);

        }

        hidden.value = selected;

        /* JOINING DATE BUTTON */

        joiningRow.innerHTML = `
            <span>Joining date</span>

            <button type="button"
                class="dtcal-trigger"
                aria-expanded="false">

                <span class="dtcal-value">
                    ${selected}
                </span>

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round">

                    <rect x="3" y="5"
                        width="18" height="16" rx="3"/>

                    <path d="M7 2v6M17 2v6M3 11h18"/>

                </svg>

            </button>
        `;

        const trigger = joiningRow.querySelector(
            ".dtcal-trigger"
        );

        /* CUSTOM CALENDAR PANEL */

        const calendar = document.createElement("section");

        calendar.className = "dtcal-panel";
        calendar.hidden = true;

        joiningRow.after(calendar);

        function updateDates() {

            hidden.value = selected;

            trigger.querySelector(
                ".dtcal-value"
            ).textContent = selected;

            expiryRow.innerHTML = `
                <span>Expiry date</span>
                <strong class="dtcal-expiry">
                    ${addMembershipDays(selected, 30)}
                </strong>
            `;

        }

        function closeCalendar() {

            calendar.hidden = true;

            trigger.setAttribute(
                "aria-expanded", "false"
            );

        }

        function renderCalendar() {

            const firstDay = new Date(
                Date.UTC(year, month, 1)
            ).getUTCDay();

            const totalDays = new Date(
                Date.UTC(year, month + 1, 0)
            ).getUTCDate();

            const monthName = new Date(
                Date.UTC(year, month, 1)
            ).toLocaleDateString("en-GB", {
                month: "long",
                year: "numeric",
                timeZone: "UTC"
            });

            let daysHTML = "";

            for (let i = 0; i < firstDay; i++) {

                daysHTML += `<div></div>`;

            }

            for (let day = 1; day <= totalDays; day++) {

                const value =
                    `${year}-` +
                    `${String(month + 1).padStart(2, "0")}-` +
                    `${String(day).padStart(2, "0")}`;

                daysHTML += `
                    <button type="button"
                        class="dtcal-day
                        ${value === selected ? "selected" : ""}
                        ${value === date() ? "today" : ""}"
                        data-date="${value}"
                        aria-label="${value}"
                        aria-pressed="${value === selected}">

                        ${day}

                    </button>
                `;

            }

            calendar.innerHTML = `

                <div class="dtcal-title">
                    Select joining date
                </div>

                <div class="dtcal-navigation">

                    <button type="button"
                        data-move="-1"
                        aria-label="Previous month">
                        &#8249;
                    </button>

                    <strong>${monthName}</strong>

                    <button type="button"
                        data-move="1"
                        aria-label="Next month">
                        &#8250;
                    </button>

                </div>

                <div class="dtcal-grid">

                    ${["Su","Mo","Tu","We","Th","Fr","Sa"]
                        .map(day =>
                            `<span class="dtcal-week">${day}</span>`
                        ).join("")}

                    ${daysHTML}

                </div>

                <div class="dtcal-footer">

                    <button type="button"
                        class="dtcal-today-btn">
                        Today
                    </button>

                    <button type="button"
                        class="dtcal-done">
                        Close
                    </button>

                </div>
            `;

            calendar.querySelectorAll("[data-move]")
                .forEach(button => {

                    button.onclick = () => {

                        const next = new Date(Date.UTC(
                            year,
                            month + Number(button.dataset.move),
                            1
                        ));

                        year = next.getUTCFullYear();
                        month = next.getUTCMonth();

                        renderCalendar();

                    };

                });

            calendar.querySelectorAll("[data-date]")
                .forEach(button => {

                    button.onclick = () => {

                        selected = button.dataset.date;

                        updateDates();
                        closeCalendar();
                        trigger.focus();

                    };

                });

            calendar.querySelector(
                ".dtcal-today-btn"
            ).onclick = () => {

                selected = date();

                updateDates();
                closeCalendar();
                trigger.focus();

            };

            calendar.querySelector(
                ".dtcal-done"
            ).onclick = () => {

                closeCalendar();
                trigger.focus();

            };

        }

        trigger.onclick = () => {

            if (!calendar.hidden) {

                closeCalendar();
                return;

            }

            current = new Date(
                selected + "T00:00:00Z"
            );

            year = current.getUTCFullYear();
            month = current.getUTCMonth();

            renderCalendar();

            calendar.hidden = false;

            trigger.setAttribute(
                "aria-expanded", "true"
            );

            calendar.scrollIntoView({
                block: "nearest",
                behavior: "smooth"
            });

        };

        updateDates();

    }

    const observer = new MutationObserver(() => {

        setupJoiningCalendar();

    });

    observer.observe(dialog, {
        attributes: true,
        attributeFilter: ["open", "class"],
        childList: true,
        subtree: true
    });

    setupJoiningCalendar();

})();
/* =========================================
   GYM OS — DESKTOP PAYMENTS PREMIUM V2
========================================= */

(function () {

    const desktop = window.matchMedia(
        "(min-width: 768px)"
    );

    const previousPayments = renderPayments;

    renderPayments = function (...args) {

        previousPayments.apply(this, args);

        if (!desktop.matches) return;

        const app = document.getElementById("app");

        const stats = app.querySelector(".dt-payment-counts");
        const table = app.querySelector("table");

        if (!stats || !table) return;

        /* PAGE HEADING */

        const heading = document.createElement("div");

        heading.className = "dtpay-heading";

        heading.innerHTML = `
            <h1>Payments</h1>
            <p>Manage membership fees and payment records.</p>
        `;

        stats.before(heading);

        /* CLICKABLE COUNTING CARDS */

        Array.from(stats.children).forEach((card, index) => {

            const filter = index === 0 ? "Paid" : "Unpaid";

            card.classList.add("dtpay-count-card");

            card.classList.toggle(
                "dtpay-selected",
                paymentFilter === filter
            );

            card.setAttribute("role", "button");
            card.setAttribute("aria-label", filter + " members");
            card.tabIndex = 0;

            card.insertAdjacentHTML("beforeend", `
                <span class="dtpay-arrow">›</span>
            `);

            card.onclick = () => {
                changePaymentFilter(filter);
            };

            card.onkeydown = e => {

                if (e.key === "Enter" || e.key === " ") {

                    e.preventDefault();
                    card.click();

                }

            };

        });

        /* FIND EXISTING FILTER BUTTONS */

        const oldFilters = Array.from(
            app.querySelectorAll("button")
        ).filter(button =>
            ["All", "Paid", "Unpaid"].includes(
                button.textContent.trim()
            )
        );

        if (!oldFilters.length) return;

        const filterParent = oldFilters[0].parentElement;

        /* NEW PAYMENT TOOLBAR */

        const toolbar = document.createElement("div");

        toolbar.className = "dtpay-toolbar";

        toolbar.innerHTML = `

            <div class="dtpay-record-heading">
                <h2>Payment Records</h2>
                <span>Membership transactions</span>
            </div>

            <div class="dtpay-filters">

                ${["All", "Paid", "Unpaid", "Cash", "UPI"]
                    .map(filter => `
                        <button type="button"
                            data-filter="${filter}"
                            class="dtpay-filter
                            ${paymentFilter === filter
                                ? "selected" : ""}">

                            ${filter}

                        </button>
                    `).join("")}

            </div>

            <div class="dtpay-search">

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round">

                    <circle cx="10.5" cy="10.5" r="7"/>
                    <path d="m16 16 5 5"/>

                </svg>

                <input type="search"
                    placeholder="Search member or mobile number..."
                    aria-label="Search payment records">

            </div>

        `;

        filterParent.before(toolbar);

        oldFilters.forEach(button => button.remove());

        if (!filterParent.children.length &&
            !filterParent.textContent.trim()) {

            filterParent.remove();

        }

        /* FILTER FUNCTIONALITY */

        toolbar.querySelectorAll("[data-filter]")
            .forEach(button => {

                button.onclick = () => {

                    changePaymentFilter(
                        button.dataset.filter
                    );

                };

            });

        /* PAYMENT TABLE */

        table.classList.add("dtpay-table");

        const rows = Array.from(
            table.querySelectorAll("tbody tr")
        );

        rows.forEach(row => {

            if (row.cells.length < 6) return;

            const statusCell = row.cells[3];

            const status = statusCell.textContent.trim();

            if (["Paid", "Unpaid"].includes(status)) {

                statusCell.innerHTML = `
                    <span class="dtpay-status
                        ${status.toLowerCase()}">

                        <i></i>${status}

                    </span>
                `;

            }

        });

        /* PREMIUM EMPTY STATE */

        const emptyRow = rows.find(row =>
            row.cells.length === 1
        );

        if (emptyRow) {

            emptyRow.cells[0].innerHTML = `

                <div class="dtpay-empty">

                    <div class="dtpay-empty-icon">

                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.6"
                            stroke-linecap="round">

                            <circle cx="12" cy="12" r="9"/>
                            <path d="m8 12 3 3 5-6"/>

                        </svg>

                    </div>

                    <h3>
                        ${paymentFilter === "Unpaid"
                            ? "No pending payment records"
                            : "No payment records"}
                    </h3>

                    <p>No transactions found in this category.</p>

                </div>

            `;

        }

        /* LIVE MEMBER SEARCH */

        const search = toolbar.querySelector("input");

        search.addEventListener("input", () => {

            const query = search.value
                .trim()
                .toLowerCase();

            rows.forEach(row => {

                if (row.cells.length < 6) return;

                const member = row.cells[0]
                    .textContent.toLowerCase();

                row.hidden = !member.includes(query);

            });

        });

    };

})();
/* =========================================
   GYM OS — DESKTOP NOTIFICATIONS & SETTINGS
========================================= */

(function () {

    const desktop = window.matchMedia(
        "(min-width: 768px)"
    );

    /* COMMON PAGE HEADING */

    function createHeading(title, description) {

        const heading = document.createElement("div");

        heading.className = "dtns-heading";

        heading.innerHTML = `
            <h1>${title}</h1>
            <p>${description}</p>
        `;

        return heading;

    }


    /* =====================================
       NOTIFICATIONS PAGE
    ===================================== */

    function upgradeNotifications() {

        const app = document.getElementById("app");

        if (!app || page !== "Notifications") return;

        if (app.querySelector(".dtn-notification-grid")) return;

        const panels = Array.from(
            app.querySelectorAll(".payment-panel")
        ).filter(panel =>
            /Expiring memberships|Expired memberships/i
                .test(panel.textContent)
        );

        if (panels.length < 2) return;

        const heading = createHeading(
            "Notifications",
            "Stay updated with membership renewals and expiry alerts."
        );

        const grid = document.createElement("div");

        grid.className = "dtn-notification-grid";

        panels[0].before(heading, grid);

        panels.slice(0, 2).forEach((panel, index) => {

            const expired = index === 1;

            panel.classList.add(
                "dtn-notification-card",
                expired ? "dtn-expired" : "dtn-expiring"
            );

            const title = Array.from(
                panel.querySelectorAll("h2, h3, h4")
            ).find(el =>
                /memberships/i.test(el.textContent)
            );

            if (title) {

                const count = title.textContent
                    .match(/\((\d+)\)/)?.[1] || "0";

                title.classList.add("dtn-card-title");

                const description = document.createElement("p");

                description.className = "dtn-description";

                description.textContent = expired
                    ? "Memberships requiring renewal"
                    : "Memberships expiring within 2 days";

                title.after(description);

                const counter = document.createElement("span");

                counter.className = "dtn-count";
                counter.textContent = count;

                panel.prepend(counter);

            }

            /* EMPTY STATE */

            const emptyText = expired
                ? "No expired memberships."
                : "No memberships expiring soon.";

            const empty = Array.from(
                panel.querySelectorAll("p, span, div")
            ).find(el =>
                el.children.length === 0 &&
                el.textContent.trim() === emptyText
            );

            if (empty) {

                empty.classList.add("dtn-empty-text");

                const emptyTitle = document.createElement("strong");

                emptyTitle.className = "dtn-empty-title";

                emptyTitle.textContent = expired
                    ? "No expired memberships"
                    : "No upcoming renewals";

                empty.before(emptyTitle);

            }

            grid.append(panel);

        });

    }


    /* =====================================
       SETTINGS PAGE
    ===================================== */

    function upgradeSettings() {

        if (page !== "Settings") return;

        const layout = document.getElementById(
            "desktopSettingsLayout"
        );

        if (!layout) return;

        if (layout.querySelector(".dtns-heading")) return;

        layout.prepend(
            createHeading(
                "Settings",
                "Manage your account and workspace preferences."
            )
        );

        /* PREFERENCES HEADING */

        const label = layout.querySelector(".ds-label");

        if (label) {

            label.textContent = "Workspace Preferences";

        }


        /* INSTALL APP CARD */

        const installButton = Array.from(
            layout.querySelectorAll("button")
        ).find(button =>
            button.textContent.trim() === "Install App"
        );

        if (installButton) {

            const installCard = Array.from(
                layout.children
            ).find(el => el.contains(installButton));

            if (installCard &&
                installCard !== installButton) {

                installCard.classList.add("dts-install-card");

                installButton.classList.add("dts-install-button");

                const icon = document.createElement("span");

                icon.className = "dts-install-icon";

                icon.innerHTML = `
                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.7"
                        stroke-linecap="round"
                        stroke-linejoin="round">

                        <rect x="3" y="3"
                            width="18" height="13" rx="2"/>

                        <path d="M8 21h8M12 16v5
                            M12 6v6m-3-3 3 3 3-3"/>

                    </svg>
                `;

                const text = document.createElement("div");

                text.className = "dts-install-text";

                text.innerHTML = `
                    <strong>Install App</strong>
                    <small>
                        Access GYM OS directly from your desktop
                    </small>
                `;

                installButton.replaceChildren(icon, text);

                const arrow = document.createElement("span");

                arrow.className = "dts-install-arrow";
                arrow.textContent = "›";

                installButton.append(arrow);

            }

        }


        /* SIGN OUT ICON */

        const signout = layout.querySelector("#signout");

        if (signout) {

            signout.innerHTML = `
                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8"
                    stroke-linecap="round"
                    stroke-linejoin="round">

                    <path d="M10 17l5-5-5-5M15 12H3"/>
                    <path d="M14 3h5a2 2 0 0 1 2 2
                        v14a2 2 0 0 1-2 2h-5"/>

                </svg>

                <span>Sign out</span>
            `;

        }

    }


    /* CONNECT EXISTING RENDER SYSTEM */

    function upgradeDesktopPages() {

        if (!desktop.matches) return;

        upgradeNotifications();
        upgradeSettings();

    }

    const previousRender = render;

    render = function (...args) {

        const result = previousRender.apply(this, args);

        upgradeDesktopPages();

        return result;

    };

    const app = document.getElementById("app");

    if (app) {

        const observer = new MutationObserver(
            upgradeDesktopPages
        );

        observer.observe(app, {
            childList: true,
            subtree: true
        });

    }

    upgradeDesktopPages();

})();