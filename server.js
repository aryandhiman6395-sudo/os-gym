require('dotenv').config();
const express=require('express'), helmet=require('helmet'), rateLimit=require('express-rate-limit'), path=require('path');
const {initializeApp,applicationDefault}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');const {getFirestore}=require('firebase-admin/firestore');
if(!process.env.OWNER_EMAIL||!process.env.FIREBASE_API_KEY)throw Error('Configure .env first');
initializeApp({credential:applicationDefault()});const store=getFirestore(),app=express();
app.use(helmet({contentSecurityPolicy:{directives:{scriptSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'","data:"],scriptSrcAttr:["'unsafe-inline'"],styleSrc:["'self'","'unsafe-inline'"],connectSrc:["'self'","https://identitytoolkit.googleapis.com","https://securetoken.googleapis.com"]}}}));app.use(express.json({limit:'700kb'}));
app.get('/api/config',(req,res)=>res.json({apiKey:process.env.FIREBASE_API_KEY}));
app.use('/api',rateLimit({windowMs:60000,limit:180}));
async function owner(req, res, next) {
    try {
        const token = (req.headers.authorization || "")
            .replace(/^Bearer /, "");

        const t = await getAuth().verifyIdToken(token, true);

        if (
            t.email?.toLowerCase() !==
            process.env.OWNER_EMAIL.toLowerCase()
        ) {
            return res.sendStatus(403);
        }

        req.uid = t.uid;
        next();

    } catch (error) {
        console.error("Firebase Auth Error:", error.code, error.message);
        return res.sendStatus(401);
    }
}
const keys=['members','payments','attendance','expenses','trainers','equipment','enquiries'];
app.get('/api/data',owner,async(req,res)=>{try{const d=await store.collection('gymOwners').doc(req.uid).get();res.json(d.exists?d.data():{data:Object.fromEntries(keys.map(k=>[k,[]])),version:0})}catch(e){res.sendStatus(500)}});
app.put('/api/data',owner,async(req,res)=>{const {data,version}=req.body||{};if(!data||!Number.isInteger(version)||!keys.every(k=>Array.isArray(data[k])&&data[k].every(r=>r&&typeof r.id==='string'&&/^[a-zA-Z0-9-]+$/.test(r.id)))||Object.keys(data).some(k=>!keys.includes(k)))return res.sendStatus(400);try{const ref=store.collection('gymOwners').doc(req.uid);await store.runTransaction(async t=>{const d=await t.get(ref);if((d.data()?.version||0)!==version)throw Error('conflict');t.set(ref,{data,version:version+1})});res.json({version:version+1})}catch(e){res.sendStatus(e.message==='conflict'?409:500)}});
app.get('/api/profile',owner,async(req,res)=>{try{const d=await store.collection('gymProfiles').doc(req.uid).get();res.json(d.exists?d.data():{name:'',gymName:'',qrImage:''})}catch{res.sendStatus(500)}});
app.put('/api/profile',owner,async(req,res)=>{try{const {name,gymName,qrImage}=req.body||{};if(typeof name!=='string'||!name.trim()||name.length>80||typeof gymName!=='string'||gymName.length>100||typeof qrImage!=='string'||qrImage.length>400000||(qrImage&&!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(qrImage)))return res.sendStatus(400);const profile={name:name.trim(),gymName:gymName.trim(),qrImage};await store.collection('gymProfiles').doc(req.uid).set(profile);res.json(profile)}catch{res.sendStatus(500)}});
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`GYM OS running on http://localhost:${PORT}`);
});