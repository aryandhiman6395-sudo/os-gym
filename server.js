require('dotenv').config();
const express=require('express'), helmet=require('helmet'), rateLimit=require('express-rate-limit'), path=require('path');
const {initializeApp,applicationDefault}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');const {getFirestore}=require('firebase-admin/firestore');
if (!process.env.FIREBASE_API_KEY) {
    throw Error("Configure Firebase API key first");
}
initializeApp({ credential: applicationDefault() });

const store = getFirestore();
const app = express();

// =====================================
// RENDER REVERSE PROXY CONFIGURATION
// =====================================

if (process.env.RENDER === "true") {
    app.set("trust proxy", 1);
}
app.use(helmet({contentSecurityPolicy:{directives:{scriptSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'","data:"],scriptSrcAttr:["'unsafe-inline'"],styleSrc:["'self'","'unsafe-inline'"],connectSrc: [
    "'self'",
    "https://identitytoolkit.googleapis.com",
    "https://securetoken.googleapis.com",
    "https://www.googleapis.com"
]
}}}));app.use(express.json({limit:'700kb'}));
app.get('/api/config',(req,res)=>res.json({apiKey:process.env.FIREBASE_API_KEY}));
/* Firebase browser SDK */

app.use(
    "/firebase-sdk",
    express.static(
        path.join(__dirname, "node_modules", "firebase")
    )
);

/* Prevent private API responses from being cached */

app.use("/api", (req, res, next) => {

    res.setHeader("Cache-Control", "no-store");

    next();

});
/* =========================================
   GYM OS 5.5 — API SECURITY
   ========================================= */

app.use("/api", rateLimit({

    windowMs: 60 * 1000,

    limit: 180,

    standardHeaders: true,

    legacyHeaders: false,

    message: {

        success: false,

        message: "Too many requests. Try again shortly."

    }

}));
/* =========================================
   GYM OS 5.0 — MULTI-TENANT AUTHENTICATION
   ========================================= */

async function owner(req, res, next) {

    try {

        const authorization =
            req.headers.authorization || "";

        if (!authorization.startsWith("Bearer ")) {

            return res.status(401).json({
                message: "Please sign in to your account."
            });

        }

        const token = authorization.slice(7);

        const user = await getAuth().verifyIdToken(
            token,
            true
        );

        if (!user.uid || !user.email) {

            return res.status(403).json({
                message: "Invalid owner account."
            });

        }

        if (!user.email_verified) {

            return res.status(403).json({
                message: "Please verify your email address."
            });

        }

        req.uid = user.uid;
        /* Reject conflicting client-supplied account IDs */

const requestedUIDs = [

    req.body?.uid,

    req.body?.ownerId,

    req.body?.gymId,

    req.query?.uid,

    req.query?.ownerId,

    req.query?.gymId

];

if (

    requestedUIDs.some(value =>

        value !== undefined &&
        value !== user.uid

    )

) {

    return res.status(403).json({

        message: "Access denied."

    });

}
        req.ownerEmail = user.email;

        next();

    } catch (error) {

        console.error(
            "Authentication error:",
            error.code
        );

        return res.status(401).json({
            message: "Invalid or expired session."
        });

    }

}
const keys=['members','payments','attendance','expenses','trainers','equipment','enquiries'];
app.get('/api/data',owner,async(req,res)=>{try{const d=await store.collection('gymOwners').doc(req.uid).get();res.json(d.exists?d.data():{data:Object.fromEntries(keys.map(k=>[k,[]])),version:0})}catch(e){res.sendStatus(500)}});
app.put('/api/data',owner,async(req,res)=>{const {data,version}=req.body||{};if(!data||!Number.isInteger(version)||!keys.every(k=>Array.isArray(data[k])&&data[k].every(r=>r&&typeof r.id==='string'&&/^[a-zA-Z0-9-]+$/.test(r.id)))||Object.keys(data).some(k=>!keys.includes(k)))return res.sendStatus(400);try{const ref=store.collection('gymOwners').doc(req.uid);await store.runTransaction(async t=>{const d=await t.get(ref);if((d.data()?.version||0)!==version)throw Error('conflict');t.set(ref,{data,version:version+1})});res.json({version:version+1})}catch(e){res.sendStatus(e.message==='conflict'?409:500)}});
/* =====================================================
   GYM OS 5.4 — PERMANENT ACCOUNT INITIALIZATION
   ===================================================== */

app.post("/api/account/initialize", async (req, res) => {

    try {

        const authorization =
            req.headers.authorization || "";

        if (!authorization.startsWith("Bearer ")) {

            return res.status(401).json({
                message: "Authentication required."
            });

        }

        const user = await getAuth().verifyIdToken(
            authorization.slice(7),
            true
        );

        if (!user.uid || !user.email) {

            return res.status(403).json({
                message: "Invalid account."
            });

        }

        const { name, gymName } = req.body || {};

        if (
            typeof name !== "string" ||
            !name.trim() ||
            name.length > 80 ||
            typeof gymName !== "string" ||
            gymName.length > 100
        ) {

            return res.status(400).json({
                message: "Invalid profile details."
            });

        }

        const profileRef = store
            .collection("gymProfiles")
            .doc(user.uid);

        const workspaceRef = store
            .collection("gymOwners")
            .doc(user.uid);

        await store.runTransaction(async transaction => {

            const profileSnapshot =
                await transaction.get(profileRef);

            const workspaceSnapshot =
                await transaction.get(workspaceRef);


            // Create profile only if it does not exist.

            if (!profileSnapshot.exists) {

                transaction.set(profileRef, {

                    name: name.trim(),

                    gymName: gymName.trim(),

                    qrImage: ""

                });

            }


            // Create workspace only for a new account.

            if (!workspaceSnapshot.exists) {

                transaction.set(workspaceRef, {

                    data: {

                        members: [],

                        payments: [],

                        attendance: [],

                        expenses: [],

                        trainers: [],

                        equipment: [],

                        enquiries: []

                    },

                    version: 0

                });

            }

        });

        res.status(200).json({

            success: true,

            message: "Gym workspace initialized."

        });

    } catch (error) {

        console.error(
            "Account initialization error:",
            error.code || error.message
        );

        res.status(500).json({

            message: "Unable to initialize account."

        });

    }

});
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