require('dotenv').config();
const express=require('express'), helmet=require('helmet'), rateLimit=require('express-rate-limit'), path=require('path');
const {initializeApp,applicationDefault}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');const {getFirestore}=require('firebase-admin/firestore');
if (!process.env.FIREBASE_API_KEY) {
    throw Error("Configure Firebase API key first");
}
initializeApp({ credential: applicationDefault() });

const store = getFirestore();
/* ==========================================
   GYM OS — PERMANENT ACCOUNT ROLE REGISTRY
========================================== */

const gymAccountRoles =
    store.collection("gymAccountRoles");

function accountRoleError() {

    const error = new Error(
        "Account role conflict."
    );

    error.code = "ACCOUNT_ROLE_CONFLICT";

    return error;

}

async function resolveAccountRole(
    transaction,
    uid,
    requestedRole = null,
requireOwnerWorkspace = false
) {

    const ref = gymAccountRoles.doc(uid);

    const [registry, profile, workspace, trainer] =
        await transaction.getAll(

            ref,

            store.collection("gymProfiles").doc(uid),

            store.collection("gymOwners").doc(uid),

            store.collection("gymTrainerProfiles").doc(uid)

        );

    const hasOwnerAccount =
        profile.exists && workspace.exists;

    let role = null;

    if (registry.exists) {

        role = registry.data().role;

        if (!["owner", "trainer"].includes(role)) {

            throw accountRoleError();

        }

        if (role === "trainer" && hasOwnerAccount) {

            throw accountRoleError();

        }

    } else if (hasOwnerAccount) {

        role = "owner";

    } else if (trainer.exists) {

        role = "trainer";

    } else if (profile.exists || workspace.exists) {

        if (requestedRole !== "owner") {

            throw accountRoleError();

        }

        role = "owner";

    } else {

        role = requestedRole;

    }

    if (!role) return null;
    if (
    requireOwnerWorkspace &&
    (role !== "owner" || !hasOwnerAccount)
) {
    return null;
}

    if (
        requestedRole === "owner" &&
        role !== "owner"
    ) {

        throw accountRoleError();

    }

    if (!registry.exists) {

        transaction.create(ref, {

            uid,

            role,

            createdAt: Date.now(),

            version: 1

        });

    }

    return role;

}
/* ==========================================
   AD.1 — DEVICE SESSION MANAGEMENT
========================================== */

const deviceCrypto = require("node:crypto");

const gymDeviceSessions =
    store.collection("gymDeviceSessions");
/* AD.4 — AUTHENTICATION SESSION REGISTRY */

const gymDeviceAuthRegistry =
    store.collection("gymDeviceAuthRegistry");

function invalidDeviceSession(message) {

    const error = new Error(message);

    error.code = "DEVICE_SESSION_INVALID";

    return error;

}
function getDeviceInformation(userAgent = "") {

    const ua = String(userAgent).slice(0, 500);

    let os = "Unknown";
    let browser = "Unknown";
    let device = "Desktop / Laptop";

    if (/Android/i.test(ua)) {
        os = "Android";
        device = "Android Device";
    } else if (/iPhone|iPad/i.test(ua)) {
        os = "iOS";
        device = /iPad/i.test(ua)
            ? "iPad"
            : "iPhone";
    } else if (/Windows/i.test(ua)) {
        os = "Windows";
        device = "Windows Computer";
    } else if (/Macintosh|Mac OS/i.test(ua)) {
        os = "macOS";
        device = "Mac";
    } else if (/Linux/i.test(ua)) {
        os = "Linux";
    }

    if (/Edg\//i.test(ua)) {
        browser = "Microsoft Edge";
    } else if (/OPR\//i.test(ua)) {
        browser = "Opera";
    } else if (/Chrome|CriOS/i.test(ua)) {
        browser = "Chrome";
    } else if (/Firefox|FxiOS/i.test(ua)) {
        browser = "Firefox";
    } else if (/Safari/i.test(ua)) {
        browser = "Safari";
    }

    return { device, os, browser };

}
/* ==========================================
   AL.1 — ACTIVITY LOGS
========================================== */

function activityRef(uid) {
    return store
        .collection("gymActivityLogs")
        .doc(uid)
        .collection("events");
}

function activityEvent(req, type, details = {}) {
    return {
        type,

        ...getDeviceInformation(
            req.get("User-Agent")
        ),

        ...details,

        createdAt: Date.now()
    };
}

async function registerDeviceSession(req, user) {

    const sessionKey =
        req.get("X-Gym-Session") || "";

    if (!/^[a-f0-9]{64}$/.test(sessionKey)) {

        throw invalidDeviceSession(
            "Invalid device session."
        );

    }

    const authTime = Number(user.auth_time);

    if (!Number.isSafeInteger(authTime) || authTime <= 0) {

        throw invalidDeviceSession(
            "Invalid authentication time."
        );

    }

    const sessionId = deviceCrypto
        .createHash("sha256")
        .update(JSON.stringify([
            user.uid,
            sessionKey
        ]))
        .digest("hex");

    const authId = deviceCrypto
        .createHash("sha256")
        .update(JSON.stringify([
            user.uid,
            authTime
        ]))
        .digest("hex");

    const ref = gymDeviceSessions.doc(sessionId);

    const registryRef =
        gymDeviceAuthRegistry.doc(authId);

    const now = Date.now();

    const information = getDeviceInformation(
        req.get("User-Agent")
    );
/* ==========================================
   GYM OS — FAST DEVICE SESSION VERIFICATION
========================================== */

const [fastSession, fastRegistry] =
    await store.getAll(ref, registryRef);

if (fastSession.exists && fastRegistry.exists) {

    const session = fastSession.data();
    const registry = fastRegistry.data();

    if (
        session.ownerId !== user.uid ||
        session.status !== "active" ||
        Number(session.authTime) !== authTime ||
        registry.sessionId !== sessionId
    ) {

        throw invalidDeviceSession(
            "Device session has ended."
        );

    }

    const lastActive = Number(
        session.lastActiveAt || 0
    );

    if (now - lastActive < 60000) {

        return sessionId;

    }

}

    await store.runTransaction(async transaction => {

        const snapshot = await transaction.get(ref);

        const registry =
            await transaction.get(registryRef);

        if (
            registry.exists &&
            registry.data().sessionId !== sessionId
        ) {

            throw invalidDeviceSession(
                "Authentication already registered."
            );

        }

        if (snapshot.exists) {

            const data = snapshot.data();

            if (

                data.ownerId !== user.uid ||

                data.status !== "active" ||

                Number(data.authTime) !== authTime

            ) {

                throw invalidDeviceSession(
                    "Device session has ended."
                );

            }

        }

        if (!registry.exists) {

            // Check existing AD.1–AD.3 records
            // before migrating the authentication.

            const previous = await transaction.get(

                gymDeviceSessions.where(
                    "ownerId",
                    "==",
                    user.uid
                )

            );

            const conflict = previous.docs.some(doc =>

                Number(doc.data().authTime) === authTime &&

                doc.id !== sessionId

            );

            if (conflict) {

                throw invalidDeviceSession(
                    "Authentication session already used."
                );

            }

        }

        if (!snapshot.exists) {

            const authAge =
                Math.floor(now / 1000) - authTime;

            if (

                registry.exists ||

                authAge < 0 ||

                authAge > 60

            ) {

                throw invalidDeviceSession(
                    "Please sign in again."
                );

            }
transaction.set(
    activityRef(user.uid).doc(),

    activityEvent(req, "login", {
        provider:
            user.firebase?.sign_in_provider ||
            "unknown"
    })
);
            transaction.set(ref, {

                ownerId: user.uid,

                ...information,

                status: "active",

                loginAt: now,

                lastActiveAt: now,

                authTime

            });

        } else if (

            now - Number(
                snapshot.data().lastActiveAt || 0
            ) >= 60000

        ) {

            transaction.update(ref, {

                lastActiveAt: now

            });

        }

        if (!registry.exists) {

            transaction.set(registryRef, {

                ownerId: user.uid,

                authTime,

                sessionId,

                createdAt: now

            });

        }

    });

    return sessionId;

}
const app = express();

// =====================================
// RENDER REVERSE PROXY CONFIGURATION
// =====================================

if (process.env.RENDER === "true") {
    app.set("trust proxy", 1);
}



/* ==========================================
   SECURITY & GOOGLE AUTHENTICATION
========================================== */

app.use(helmet({

    crossOriginOpenerPolicy: {
        policy: "same-origin-allow-popups"
    },

    contentSecurityPolicy: {

        directives: {

            scriptSrc: [
                "'self'",
                "'unsafe-inline'",
                "https://apis.google.com"
            ],

            imgSrc: [
                "'self'",
                "data:"
            ],

            scriptSrcAttr: [
                "'unsafe-inline'"
            ],

            styleSrc: [
                "'self'",
                "'unsafe-inline'"
            ],

            frameSrc: [
                "'self'",
                `https://${process.env.FIREBASE_AUTH_DOMAIN}`,
                "https://accounts.google.com"
            ],

            connectSrc: [
                "'self'",
                "https://identitytoolkit.googleapis.com",
                "https://securetoken.googleapis.com",
                "https://www.googleapis.com",
                "https://apis.google.com",
                "https://accounts.google.com",
                "https://www.google.com",
                `https://${process.env.FIREBASE_AUTH_DOMAIN}`
            ]

        }

    }

}));

app.use(express.json({ limit: "700kb" }));



app.get("/api/config", (req, res) => {
    res.json({
        apiKey: process.env.FIREBASE_API_KEY,
        authDomain: process.env.FIREBASE_AUTH_DOMAIN
    });
});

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

async function authenticatedAccount(req, res, next) {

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

/* AD.1 — Verify and register device session */

req.deviceSessionId =
    await registerDeviceSession(req, user);

next();
    } catch (error) {

    if (error.code === "DEVICE_SESSION_INVALID") {

        return res.status(401).json({

            success: false,

            code: "DEVICE_SESSION_INVALID",

            message: "Device session is invalid."

        });

    }

    console.error(
        "Authentication error:",
        error.code
    );


        return res.status(401).json({
            message: "Invalid or expired session."
        });

    }

}

/* ==========================================
   GYM OS — OWNER ACCOUNT ISOLATION
========================================== */

/* ==========================================
   GYM OS — OWNER ACCOUNT ISOLATION
========================================== */

/* ==========================================
   GYM OS — OPTIMIZED OWNER AUTHORIZATION
========================================== */

async function owner(req, res, next) {

    return authenticatedAccount(req, res, async () => {

        try {

            /* GYM OS — FAST OWNER ROLE VERIFICATION */

const [registry, profile, gymWorkspace] =
    await store.getAll(

        gymAccountRoles.doc(req.uid),

        store.collection("gymProfiles").doc(req.uid),

        store.collection("gymOwners").doc(req.uid),

        {
            fieldMask: ["role", "publicGymId"]
        }

    );

let role = null;

if (
    registry.exists &&
    registry.data().role === "owner" &&
    profile.exists &&
    gymWorkspace.exists
) {

    role = "owner";

    req.verifiedGymId =
        profile.data().publicGymId || null;

} else {

    // Preserve existing account migration
    // and account conflict verification.

    role = await store.runTransaction(
        async transaction => {

            return resolveAccountRole(
                transaction,
                req.uid,
                null,
                true
            );

        }
    );

}

            if (role !== "owner") {

                return res.status(403).json({

                    success: false,

                    code: "OWNER_ACCESS_REQUIRED",

                    message: "Owner account required."

                });

            }

            req.accountRole = "owner";

            return next();

        } catch (error) {

            if (error.code === "ACCOUNT_ROLE_CONFLICT") {

                return res.status(403).json({

                    success: false,

                    code: error.code,

                    message: "Account role conflict."

                });

            }

            console.error(
                "Owner authorization:",
                error.message
            );

            return res.status(500).json({

                success: false,

                message: "Unable to verify owner access."

            });

        }

    });

}
const keys=['members','payments','attendance','expenses','trainers','equipment','enquiries'];
/* ==========================================
   GYM OS — FAST WORKSPACE BOOTSTRAP
========================================== */
/* ==========================================
   AL.2 — FETCH PRIVATE ACTIVITY LOGS
========================================== */

app.get("/api/activity-logs", owner,
async (req, res) => {

    try {

        const snapshot = await activityRef(req.uid)
            .orderBy("createdAt", "desc")
            .limit(50)
            .get();

        const logs = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        return res.json({ logs });

    } catch (error) {

        console.error(
            "Activity logs:",
            error.code || error.message
        );

        return res.status(500).json({
            message: "Unable to load activity logs."
        });

    }

});

/* ==========================================
   GYM OS — SECURE OWNER BOOTSTRAP
========================================== */

app.get("/api/bootstrap", authenticatedAccount, async (req, res) => {

    try {

        const startup = await store.runTransaction(
            async transaction => {

                const [profile, workspace] =
                    await transaction.getAll(

                        store.collection("gymProfiles")
                            .doc(req.uid),

                        store.collection("gymOwners")
                            .doc(req.uid)

                    );

                const role = await resolveAccountRole(
                    transaction,
                    req.uid
                );

                if (role === "trainer") {

                    return {
                        denied: true
                    };

                }

                return {

                    accountRole: role,

                    profile: profile.exists
                        ? profile.data()
                        : {
                            name: "",
                            gymName: "",
                            qrImage: ""
                        },

                    cloud: workspace.exists
                        ? workspace.data()
                        : {
                            data: Object.fromEntries(
                                keys.map(k => [k, []])
                            ),
                            version: 0
                        }

                };

            }
        );

        if (startup.denied) {

            return res.status(403).json({

                success: false,

                code: "TRAINER_ACCOUNT_RESTRICTED",

                message: "This account is registered as a Trainer. Please use Trainer login."

            });

        }

        return res.json(startup);

    } catch (error) {

        if (error.code === "ACCOUNT_ROLE_CONFLICT") {

            return res.status(403).json({

                success: false,

                code: error.code,

                message: "Account role conflict."

            });

        }

        console.error(
            "Bootstrap error:",
            error.code || error.message
        );

        return res.status(500).json({

            success: false,

            message: "Unable to initialize workspace."

        });

    }

});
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

       const {
    name,
    gymName,
    firstName = "",
    lastName = "",
    state = "",
    city = "",
    contact = ""
} = req.body || {};

const extraFields = [
    [firstName, 40],
    [lastName, 39],
    [state, 60],
    [city, 60],
    [contact, 10]
];

if (
    extraFields.some(([value, max]) =>
        typeof value !== "string" || value.length > max
    ) ||
    (contact && !/^[6-9][0-9]{9}$/.test(contact))
) {
    return res.status(400).json({
        message: "Invalid registration details."
    });
}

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

/* Verify permanent account role */

await resolveAccountRole(

    transaction,

    user.uid,

    "owner"

);


            // Create profile only if it does not exist.

            if (!profileSnapshot.exists) {

                transaction.set(profileRef, {
    name: name.trim(),

    firstName: firstName.trim() ||
        name.trim().split(/\s+/)[0],

    lastName: lastName.trim(),

    gymName: gymName.trim(),

    email: user.email,

    state: state.trim(),

    city: city.trim(),

    contact: contact.trim(),

    qrImage: "",

    createdAt: new Date().toISOString()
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
if (
    error.code === "TRAINER_ACCOUNT_RESTRICTED" ||
    error.code === "ACCOUNT_ROLE_CONFLICT"
) {

    return res.status(403).json({

        success: false,

        code: "TRAINER_ACCOUNT_RESTRICTED",

        message: "This account is registered as a Trainer."

    });

}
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
app.put("/api/profile", owner, async (req, res) => {

    try {

        const {
    name,
    gymName,
    qrImage,
    firstName,
    lastName,
    state,
    city,
    contact
} = req.body || {};

        if (
            typeof name !== "string" ||
            !name.trim() ||
            name.length > 80 ||
            typeof gymName !== "string" ||
            gymName.length > 100 ||
            typeof qrImage !== "string" ||
            qrImage.length > 400000 ||
            (
                qrImage &&
                !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(qrImage)
            )
        ) {
            return res.sendStatus(400);
        }

       const profile = {
    name: name.trim(),
    gymName: gymName.trim(),
    qrImage
};

const editableFields = [
    ["firstName", firstName, 40],
    ["lastName", lastName, 39],
    ["state", state, 60],
    ["city", city, 60],
    ["contact", contact, 10]
];

for (const [key, value, max] of editableFields) {

    if (value === undefined) continue;

    if (
        typeof value !== "string" ||
        value.trim().length > max
    ) {
        return res.status(400).json({
            message: "Invalid profile details."
        });
    }

    if (
        key === "contact" &&
        value.trim() &&
        !/^[6-9][0-9]{9}$/.test(value.trim())
    ) {
        return res.status(400).json({
            message: "Invalid contact number."
        });
    }

    profile[key] = value.trim();
}

if (firstName !== undefined || lastName !== undefined) {

    if (!profile.firstName || profile.lastName === undefined) {
        return res.status(400).json({
            message: "Enter valid name details."
        });
    }

    profile.name =
        `${profile.firstName} ${profile.lastName}`.trim();
}

        const ref = store
            .collection("gymProfiles")
            .doc(req.uid);

        await ref.set(profile, { merge: true });

        const updated = await ref.get();

        res.json(updated.data());

    } catch (error) {

        console.error("Profile update error:", error.message);

        res.sendStatus(500);

    }

});
app.get("/vendor/exceljs.min.js", (req, res) => {

    res.sendFile(
        require("path").join(
            __dirname,
            "node_modules",
            "exceljs",
            "dist",
            "exceljs.min.js"
        )
    );

});

/* GYM OS — PDF DOWNLOAD LIBRARY */

app.get("/html2pdf.bundle.min.js", (req, res) => {

    res.sendFile(
        path.join(
            __dirname,
            "node_modules",
            "html2pdf.js",
            "dist",
            "html2pdf.bundle.min.js"
        )
    );

});
/* GYM OS — PUBLIC SERVER HEALTH CHECK */

app.get("/healthz", (req, res) => {

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cache-Control", "no-store");

    res.status(200).json({
        success: true,
        service: "GYM OS",
        status: "ready"
    });

});
/* ==========================================
   GYM OS — SECURE TRAINER INVITATIONS
========================================== */

const teamCrypto = require("node:crypto");

const trainerInvitations =
    store.collection("gymTrainerInvitations");

/* CREATE INVITATION */

app.post("/api/team/invite", owner, async (req, res) => {

    try {

        const email = String(
            req.body?.email || ""
        ).trim().toLowerCase();

        if (
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {

            return res.status(400).json({
                message: "Enter a valid trainer email."
            });

        }

        if (email === req.ownerEmail.toLowerCase()) {

            return res.status(400).json({
                message: "You cannot invite yourself."
            });

        }

        const profile = await store
            .collection("gymProfiles")
            .doc(req.uid)
            .get();

        if (!profile.exists) {

            return res.status(403).json({
                message: "Owner profile not found."
            });

        }

        const invitationCode = teamCrypto
            .randomBytes(32)
            .toString("hex");

        const invitationId = teamCrypto
            .createHash("sha256")
            .update(invitationCode)
            .digest("hex");

        const expiresAt =
            Date.now() + 7 * 24 * 60 * 60 * 1000;

        await trainerInvitations.doc(invitationId).set({

            ownerId: req.uid,

            gymName: profile.data().gymName || "Gym",

            email,

            role: "trainer",

            status: "pending",

            permissions: {

                viewMembers: true,

                addMembers: false,

                editMembers: false,

                collectPayments: false,

                viewRevenue: false,

                deleteMembers: false

            },

            createdAt: Date.now(),

            expiresAt

        });

        res.status(201).json({

            success: true,

            invitationCode,

            expiresAt

        });

    } catch (error) {

        console.error(
            "Trainer invitation error:",
            error.code || error.message
        );

        res.status(500).json({

            message: "Unable to create invitation."

        });

    }

});

/* LIST OWNER INVITATIONS */

app.get("/api/team/invitations", owner, async (req, res) => {

    try {

        const snapshot = await trainerInvitations
            .where("ownerId", "==", req.uid)
            .get();

        const invitations = snapshot.docs.map(doc => {

            const data = doc.data();

            return {

                id: doc.id,

                email: data.email,

                role: data.role,

                status:
                    data.status === "pending" &&
                    data.expiresAt <= Date.now()
                        ? "expired"
                        : data.status,

                createdAt: data.createdAt,

                expiresAt: data.expiresAt

            };

        });

        res.json({ invitations });

    } catch (error) {

        res.status(500).json({

            message: "Unable to load invitations."

        });

    }

});

/* CANCEL PENDING INVITATION */

app.delete(
    "/api/team/invitations/:id",
    owner,
    async (req, res) => {

        try {

            if (!/^[a-f0-9]{64}$/.test(req.params.id)) {

                return res.sendStatus(400);

            }

            const ref = trainerInvitations
                .doc(req.params.id);

            const cancelled = await store.runTransaction(
                async transaction => {

                    const snapshot =
                        await transaction.get(ref);

                    if (
                        !snapshot.exists ||
                        snapshot.data().ownerId !== req.uid ||
                        snapshot.data().status !== "pending"
                    ) {

                        return false;

                    }

                    transaction.update(ref, {

                        status: "cancelled",

                        cancelledAt: Date.now()

                    });

                    return true;

                }
            );

            if (!cancelled) {

                return res.sendStatus(404);

            }

            res.json({ success: true });

        } catch (error) {

            res.sendStatus(500);

        }

    }
);
/* ==========================================
   GYM OS — PERMANENT UNIQUE GYM ID
========================================== */

const gymIdRegistry = store.collection("gymIdRegistry");

async function ensurePermanentGymId(uid) {

    const profileRef = store
        .collection("gymProfiles")
        .doc(uid);

        /* FAST EXISTING GYM ID LOOKUP */

const existingProfile = await profileRef.get();

if (!existingProfile.exists) {

    throw new Error("Owner profile not found.");

}

const savedGymId =
    existingProfile.data().publicGymId;

if (savedGymId) {

    return savedGymId;

}


    for (let attempt = 0; attempt < 10; attempt++) {

        const candidate = "GYM-" + teamCrypto
            .randomBytes(4)
            .toString("hex")
            .toUpperCase();

        const registryRef = gymIdRegistry.doc(candidate);

        const result = await store.runTransaction(
            async transaction => {

                const profile = await transaction.get(profileRef);

                if (!profile.exists) {
                    throw new Error("Owner profile not found.");
                }

                const existingId = profile.data().publicGymId;

                // Preserve the permanent Gym ID.

                if (existingId) {
                    return existingId;
                }

                const registry = await transaction.get(registryRef);

                // Prevent duplicate Gym IDs.

                if (registry.exists) {
                    return null;
                }

                transaction.set(registryRef, {

                    ownerId: uid,

                    createdAt: Date.now()

                });

                transaction.update(profileRef, {

                    publicGymId: candidate

                });

                return candidate;

            }
        );

        if (result) return result;

    }

    throw new Error("Unable to generate Gym ID.");

}


/* GET OWNER'S PERMANENT GYM ID */

app.get("/api/team/gym-id", owner, async (req, res) => {

    try {

        const gymId =
    req.verifiedGymId ||
    await ensurePermanentGymId(req.uid);

        res.json({

            success: true,

            gymId

        });

    } catch (error) {

        console.error("Gym ID error:", error.message);

        res.status(500).json({

            success: false,

            message: "Unable to load Gym ID."

        });

    }

});
/* ==========================================
   GYM OS — FIND GYM & JOIN REQUESTS
========================================== */

const gymJoinRequests =
    store.collection("gymJoinRequests");
/* MT.5 — STAFF ACTIVITY */

const gymStaffActivity =
    store.collection("gymStaffActivity");

function writeStaffActivity(
    transaction,
    ownerId,
    staffId,
    actorId,
    type,
    details = {}
) {
    const ref = gymStaffActivity
        .doc(staffId)
        .collection("events")
        .doc();

    transaction.set(ref, {
        ownerId,
        staffId,
        actorId,
        type,
        details,
        createdAt: Date.now()
    });
}
const gymSearchLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false
});

function normalizePublicGymId(value) {

    return String(value || "")
        .trim()
        .toUpperCase();

}

/* TRAINER — VERIFY GYM BEFORE LOGIN */

app.post(
    "/api/trainer/verify-gym",

    rateLimit({
        windowMs: 60 * 1000,
        limit: 10,
        standardHeaders: true,
        legacyHeaders: false
    }),

    async (req, res) => {

        try {

            const code = normalizePublicGymId(
                req.body?.code || ""
            );

            if (!/^GYM-[A-F0-9]{8}$/.test(code)) {

                return res.status(400).json({
                    found: false,
                    message: "Enter a valid Gym ID."
                });

            }

            const registry =
                await gymIdRegistry.doc(code).get();

            if (!registry.exists) {

                return res.json({
                    found: false,
                    message: "Gym not found."
                });

            }

            const ownerId = registry.data().ownerId;

            const profile = await store
                .collection("gymProfiles")
                .doc(ownerId)
                .get();

            return res.json({
                found: profile.exists
            });

        } catch (error) {

            return res.status(500).json({
                found: false,
                message: "Unable to verify Gym ID."
            });

        }

    }
);

/* FIND GYM */

app.get(
    "/api/team/find/:code",
    authenticatedAccount,
    gymSearchLimiter,
    async (req, res) => {

        try {

            const code = normalizePublicGymId(
                req.params.code
            );

            if (!/^GYM-[A-F0-9]{8}$/.test(code)) {

                return res.status(400).json({
                    message: "Invalid Gym ID."
                });

            }

            const registry =
                await gymIdRegistry.doc(code).get();

            if (!registry.exists) {

                return res.json({
                    found: false
                });

            }

            const ownerId = registry.data().ownerId;

            if (ownerId === req.uid) {

                return res.json({
                    found: false,
                    ownGym: true
                });

            }

            const profile = await store
                .collection("gymProfiles")
                .doc(ownerId)
                .get();

            if (!profile.exists) {

                return res.json({
                    found: false
                });

            }

            res.json({

                found: true,

                gym: {
                    code,
                    name: profile.data().gymName || "Gym",
                    ownerName: profile.data().name || "Owner"
                }

            });

        } catch (error) {

            console.error("Gym search error:", error.message);

            res.status(500).json({
                message: "Unable to find gym."
            });

        }

    }
);
/* ==========================================
   GYM OS — TRAINER ACCOUNT INITIALIZATION
========================================== */

/* ==========================================
   GYM OS — TRAINER PROFILE INITIALIZATION
========================================== */

function isTrainerProfileComplete(profile) {

    return Boolean(
        profile &&
        profile.profileCompleted === true &&
        profile.role === "trainer" &&
        profile.name?.trim() &&
        Number.isInteger(profile.age) &&
        profile.age >= 18 &&
        profile.age <= 100 &&
        profile.gender &&
        profile.city?.trim() &&
        profile.state?.trim()
    );

}

app.post(
    "/api/trainer/initialize",
    authenticatedAccount,
    async (req, res) => {

        try {

            const user = await getAuth().getUser(req.uid);

            const ref = store
                .collection("gymTrainerProfiles")
                .doc(req.uid);

            const submitted = req.body?.profile;

            let details = null;

            if (submitted !== undefined) {

                const clean = value =>
                    typeof value === "string"
                        ? value.trim()
                        : "";

                details = {
                    name: clean(submitted?.name),
                    age: submitted?.age,
                    gender: clean(submitted?.gender),
                    city: clean(submitted?.city),
                    state: clean(submitted?.state)
                };

                if (
                    !details.name ||
                    details.name.length > 80 ||
                    !Number.isInteger(details.age) ||
                    details.age < 18 ||
                    details.age > 100 ||
                    !["Male", "Female", "Other",
                      "Prefer not to say"]
                        .includes(details.gender) ||
                    !details.city ||
                    details.city.length > 80 ||
                    !details.state ||
                    details.state.length > 80
                ) {

                    return res.status(400).json({
                        success: false,
                        message: "Enter valid trainer details."
                    });

                }

            }

            const result = await store.runTransaction(
                async transaction => {

                    const snapshot =
                        await transaction.get(ref);

                    const accountRole =
                        await resolveAccountRole(
                            transaction,
                            req.uid,
                            "trainer"
                        );

                    const existing = snapshot.exists
                        ? snapshot.data()
                        : {};

                    let profile = {

                        ...existing,

                        name: existing.name ||
                            String(
                                user.displayName || "Trainer"
                            ).trim().slice(0, 80),

                        email: req.ownerEmail,
                        role: "trainer",

                        createdAt:
                            existing.createdAt || Date.now()

                    };

                    if (details) {

                        profile = {
                            ...profile,
                            ...details,
                            profileCompleted: true,
                            updatedAt: Date.now()
                        };

                    }

                    transaction.set(
                        ref,
                        profile,
                        { merge: true }
                    );

                    return {
                        accountRole,
                        profile,
                        profileCompleted:
                            isTrainerProfileComplete(profile)
                    };

                }
            );

            return res.json({

                success: true,
                role: "trainer",

                accountRole: result.accountRole,

                profileCompleted:
                    result.profileCompleted,

                profile: result.profile

            });

        } catch (error) {

            if (error.code === "ACCOUNT_ROLE_CONFLICT") {

                return res.status(403).json({

                    success: false,
                    code: error.code,
                    message: "Account role conflict."

                });

            }

            console.error(
                "Trainer initialization:",
                error.message
            );

            return res.status(500).json({

                success: false,
                message: "Unable to save trainer profile."

            });

        }

    }
);

/* SEND JOIN REQUEST */

app.post(
    "/api/team/join",
    authenticatedAccount,
    gymSearchLimiter,
    async (req, res) => {

        try {

            const code = normalizePublicGymId(
                req.body?.code
            );

            if (!/^GYM-[A-F0-9]{8}$/.test(code)) {

                return res.status(400).json({
                    message: "Invalid Gym ID."
                });

            }

            const result = await store.runTransaction(
                async transaction => {

                    const registry = await transaction.get(
                        gymIdRegistry.doc(code)
                    );

                    if (!registry.exists) {
                        return { success: false };
                    }

                    const ownerId = registry.data().ownerId;

                    if (ownerId === req.uid) {
                        return { success: false };
                    }

                    const trainerProfile = await transaction.get(
    store.collection("gymTrainerProfiles")
        .doc(req.uid)
);

const trainer = trainerProfile.exists
    ? trainerProfile
    : await transaction.get(
        store.collection("gymProfiles")
            .doc(req.uid)
    );

                    const gym = await transaction.get(
                        store.collection("gymProfiles")
                            .doc(ownerId)
                    );

                    if (!trainer.exists || !gym.exists) {
                        return { success: false };
                    }

                    const requestId = teamCrypto
                        .createHash("sha256")
                        .update(JSON.stringify([
                            ownerId,
                            req.uid
                        ]))
                        .digest("hex");

                    const ref = gymJoinRequests.doc(requestId);

                    const existing =
                        await transaction.get(ref);

                    if (existing.exists) {

                        return {
                            success: true,
                            status: existing.data().status
                        };

                    }

                    transaction.set(ref, {

                        ownerId,

                        trainerId: req.uid,

                        trainerName:
                            trainer.data().name || "Trainer",

                        trainerEmail: req.ownerEmail,

                        gymCode: code,

                        gymName:
                            gym.data().gymName || "Gym",

                        role: "trainer",

                        status: "pending",

                        createdAt: Date.now()

                    });

                    return {
                        success: true,
                        status: "pending"
                    };

                }
            );

            res.json(result);

        } catch (error) {

            console.error("Join request error:", error.message);

            res.status(500).json({
                message: "Unable to send join request."
            });

        }

    }
);


/* TRAINER'S WORKSPACES */

app.get("/api/team/my-workspaces", authenticatedAccount, async (req, res) => {

    try {

        const snapshot = await gymJoinRequests
            .where("trainerId", "==", req.uid)
            .get();

        const workspaces = snapshot.docs.map(doc => {

            const data = doc.data();

            return {

                code: data.gymCode,

                name: data.gymName,

                status: data.status,

                createdAt: data.createdAt

            };

        });

        res.json({ workspaces });

    } catch (error) {

        res.status(500).json({
            message: "Unable to load workspaces."
        });

    }

});

/* ==========================================
   GYM OS — OWNER TEAM MANAGEMENT
========================================== */
/* ==========================================
   GYM OS — OPTIMIZED SHARE DASHBOARD API
========================================== */

app.get("/api/team/share-dashboard", owner, async (req, res) => {

    try {

        const [gymId, snapshot] = await Promise.all([

          req.verifiedGymId ||
    ensurePermanentGymId(req.uid),

            gymJoinRequests
                .where("ownerId", "==", req.uid)
                .get()

        ]);

        const requests = snapshot.docs.map(doc => {

            const data = doc.data();

            return {
                id: doc.id,
                name: data.trainerName,
                email: data.trainerEmail,
                staffRole: data.staffRole || "Trainer",
                permissions: data.permissions || {},
                status: data.status,
                createdAt: data.createdAt
            };

        });

        requests.sort(
            (a, b) => b.createdAt - a.createdAt
        );

        res.set("Cache-Control", "no-store");

        res.json({
            success: true,
            gymId,
            requests
        });

    } catch (error) {

        console.error(
            "Share Dashboard error:",
            error.message
        );

        res.status(500).json({
            success: false,
            message: "Unable to load Share Dashboard."
        });

    }

});
/* GET OWNER JOIN REQUESTS */

app.get("/api/team/requests", owner, async (req, res) => {

    try {

        const snapshot = await gymJoinRequests
            .where("ownerId", "==", req.uid)
            .get();

        const requests = snapshot.docs.map(doc => {

            const data = doc.data();

            return {

                id: doc.id,

                name: data.trainerName,

                email: data.trainerEmail,

staffRole: data.staffRole || "Trainer",

permissions: data.permissions || {},
                status: data.status,

                createdAt: data.createdAt

            };

        });

        requests.sort(
            (a, b) => b.createdAt - a.createdAt
        );

        res.json({

            success: true,

            requests

        });

    } catch (error) {

        console.error("Team requests error:", error.message);

        res.status(500).json({

            success: false,

            message: "Unable to load join requests."

        });

    }

});
/* ==========================================
   GYM OS — MT.2 STAFF MANAGEMENT
========================================== */

app.patch(
    "/api/team/staff/:id",
    owner,
    async (req, res) => {

        try {

            const id = req.params.id;

            const { action, staffRole } =
                req.body || {};

            const allowedRoles = [
                "Trainer",
                "Senior Trainer",
                "Manager"
            ];

            const allowedActions = [
                "role",
                "suspend",
                "reactivate"
            ];

            if (
                !/^[a-f0-9]{64}$/.test(id) ||
                !allowedActions.includes(action)
            ) {

                return res.status(400).json({
                    success: false,
                    message: "Invalid staff request."
                });

            }

            if (
                action === "role" &&
                !allowedRoles.includes(staffRole)
            ) {

                return res.status(400).json({
                    success: false,
                    message: "Invalid staff role."
                });

            }

            const ref = gymJoinRequests.doc(id);

            const result = await store.runTransaction(
                async transaction => {

                    const snapshot =
                        await transaction.get(ref);

                    if (!snapshot.exists) {

                        return { error: 404 };

                    }

                    const data = snapshot.data();

                    // Only the gym owner can manage staff.

                    if (data.ownerId !== req.uid) {

                        return { error: 403 };

                    }

                    if (
                        !["approved", "suspended"]
                            .includes(data.status)
                    ) {

                        return { error: 409 };

                    }

                    const changes = {

                        updatedAt: Date.now(),

                        updatedBy: req.uid

                    };

                    if (action === "role") {

                        changes.staffRole = staffRole;

                    }

                    if (action === "suspend") {

                        if (data.status !== "approved") {

                            return { error: 409 };

                        }

                        changes.status = "suspended";

                        changes.suspendedAt = Date.now();

                    }

                    if (action === "reactivate") {

                        if (data.status !== "suspended") {

                            return { error: 409 };

                        }

                        changes.status = "approved";

                        changes.reactivatedAt = Date.now();

                    }

                    // Preserve existing permissions.
                    // Suspended access is blocked by status.

                    transaction.update(ref, changes);
const activityTypes = {
    role: "role_updated",
    suspend: "access_suspended",
    reactivate: "access_reactivated"
};

writeStaffActivity(
    transaction,
    req.uid,
    id,
    req.uid,
    activityTypes[action],
    action === "role"
        ? {
            previousRole: data.staffRole || "Trainer",
            newRole: staffRole
        }
        : {}
);
                    return {

                        success: true,

                        status:
                            changes.status || data.status,

                        staffRole:
                            changes.staffRole ||
                            data.staffRole ||
                            "Trainer"

                    };

                }
            );

            if (result.error) {

                return res.status(result.error).json({

                    success: false,

                    message: "Staff record unavailable or changed. Refresh and try again."

                });

            }

            return res.json(result);

        } catch (error) {

            console.error(
                "Staff management error:",
                error.message
            );

            return res.status(500).json({

                success: false,

                message: "Unable to update staff."

            });

        }

    }
);

/* APPROVE, REJECT OR REMOVE TRAINER */

app.patch(
    "/api/team/requests/:id",
    owner,
    async (req, res) => {

        try {

            const requestId = req.params.id;

            const action = req.body?.action;

            if (
                !/^[a-f0-9]{64}$/.test(requestId) ||
                !["approve", "reject", "revoke"].includes(action)
            ) {

                return res.status(400).json({

                    message: "Invalid request."

                });

            }

            const ref = gymJoinRequests.doc(requestId);

            const result = await store.runTransaction(
                async transaction => {

                    const snapshot =
                        await transaction.get(ref);

                    if (!snapshot.exists) {

                        return { error: 404 };

                    }

                    const data = snapshot.data();

                    // Only the gym owner can manage this request.

                    if (data.ownerId !== req.uid) {

                        return { error: 403 };

                    }

                    if (
                        ["approve", "reject"].includes(action) &&
                        data.status !== "pending"
                    ) {

                        return { error: 409 };

                    }

                   if (
    action === "revoke" &&
    !["approved", "suspended"].includes(data.status)
) {

                        return { error: 409 };

                    }

                    const nextStatus = {

                        approve: "approved",

                        reject: "rejected",

                        revoke: "revoked"

                    }[action];

                    transaction.update(ref, {

                        status: nextStatus,

                        updatedAt: Date.now(),

                        permissions: {

                            viewMembers: action === "approve",

                            addMembers: false,

                            editMembers: false,

                            collectPayments: false,

                            viewRevenue: false,

                            deleteMembers: false,

                            manageTeam: false

                        }

                    });

                    return {

                        success: true,

                        status: nextStatus

                    };

                }
            );

            if (result.error) {

                return res.status(result.error).json({

                    success: false,

                    message: "Unable to update request."

                });

            }

            res.json(result);

        } catch (error) {

            console.error("Team update error:", error.message);

            res.status(500).json({

                success: false,

                message: "Unable to update trainer access."

            });

        }

    }
);

/* ==========================================
   GYM OS — SECURE TRAINER WORKSPACE
========================================== */

app.get(
    "/api/team/workspace/:code",
   authenticatedAccount,
    async (req, res) => {

        try {

            const code = normalizePublicGymId(
                req.params.code
            );

            if (!/^GYM-[A-F0-9]{8}$/.test(code)) {

                return res.status(400).json({
                    message: "Invalid Gym ID."
                });

            }

            const result = await store.runTransaction(
                async transaction => {

                    const registry = await transaction.get(
                        gymIdRegistry.doc(code)
                    );

                    if (!registry.exists) {
                        return null;
                    }

                    const ownerId = registry.data().ownerId;

                    const requestId = teamCrypto
                        .createHash("sha256")
                        .update(JSON.stringify([
                            ownerId,
                            req.uid
                        ]))
                        .digest("hex");

                    const access = await transaction.get(
                        gymJoinRequests.doc(requestId)
                    );

                    if (!access.exists) {
                        return null;
                    }

                    const permission = access.data();

                    if (
                        permission.ownerId !== ownerId ||
                        permission.trainerId !== req.uid ||
                        permission.status !== "approved" ||
                        permission.permissions?.viewMembers !== true
                    ) {
                        return null;
                    }

                    const profile = await transaction.get(
                        store.collection("gymProfiles")
                            .doc(ownerId)
                    );

                    const gym = await transaction.get(
                        store.collection("gymOwners")
                            .doc(ownerId)
                    );

                    if (!profile.exists || !gym.exists) {
                        return null;
                    }

                    const records =
                        gym.data()?.data?.members || [];
              
                        const canCollect =
    permission.permissions?.collectPayments === true;

const allPayments = gym.data()?.data?.payments || [];

const pendingPayments = canCollect

    ? allPayments.filter(p =>

        p.paymentStatus === "Unpaid" &&
        Number(p.dueAmount) > 0 &&
        records.some(m =>
            m.id === p.memberId &&
            m.start === p.cycleStart
        )

    ).map(p => ({

        id: p.id,
        memberId: p.memberId,
        dueAmount: Number(p.dueAmount),
        cycleStart: p.cycleStart,
        cycleEnd: p.cycleEnd,
        type: "Membership"

    }))

    : [];


/* AUTOMATIC RENEWAL PAYMENT LIST */

if (canCollect) {

    records.forEach(m => {

        const current = allPayments.find(p =>
            p.memberId === m.id &&
            p.cycleStart === m.start
        );

        const fee = Number(m.fee);

        if (
            trainerMembershipStatus(m, allPayments)
                !== "Expired" ||
            !current ||
            current.paymentStatus === "Unpaid" ||
            !Number.isFinite(fee) ||
            fee <= 0
        ) return;

        pendingPayments.push({

            id: `renewal-${m.id}-${m.start}`,
            memberId: m.id,
            dueAmount: fee,
            cycleStart: m.start,
            cycleEnd: m.end,
            type: "Renewal"

        });

    });

}


    /* TRAINER FINANCIAL REPORTS */

const canViewRevenue =
    permission.permissions?.viewRevenue === true;

const financialReport = canViewRevenue

    ? buildTrainerFinancialReport(
        gym.data()?.data || {}
    )

    : null;
                    // Return only permitted member fields.

                    const members = records.map(m => ({

    id: m.id,
    name: m.name || "",
    phone: m.phone || "",
    plan: m.plan || "Monthly",
    start: m.start || "",
    end: m.end || "",
    frozen: Boolean(m.frozen),
    membershipStatus: trainerMembershipStatus(
    m,
    gym.data()?.data?.payments || []
),

    ...(permission.permissions?.editMembers === true
        ? { fee: Number(m.fee || 0) }
        : {})

}));

                    return {

                        success: true,

                        gym: {

                            code,

                            name:
                                profile.data().gymName ||
                                "Gym",

                            ownerName:
                                profile.data().name ||
                                "Owner"

                        },

                        role: "trainer",

                       permissions: {

    viewMembers: true,

    addMembers:
        permission.permissions?.addMembers === true,

    editMembers:
        permission.permissions?.editMembers === true,

    deleteMembers:
        permission.permissions?.deleteMembers === true,

    collectPayments:
        permission.permissions?.collectPayments === true,

    viewRevenue:
        permission.permissions?.viewRevenue === true

},

                       
members,

pendingPayments,

financialReport,

qrImage: canCollect
    ? profile.data().qrImage || ""
    : ""
                    };

                }
            );

            if (!result) {

                return res.status(403).json({

                    success: false,

                    message: "Gym access denied."

                });

            }

            res.json(result);

        } catch (error) {

            console.error(
                "Trainer workspace error:",
                error.message
            );

            res.status(500).json({

                message: "Unable to load workspace."

            });

        }

    }
);

/* ==========================================
   GYM OS — ROLES & PERMISSIONS
========================================== */

const trainerPermissionKeys = [

    "viewMembers",
    "addMembers",
    "editMembers",
    "collectPayments",
    "viewRevenue",
    "deleteMembers"

];

app.patch(
    "/api/team/permissions/:id",
    owner,
    async (req, res) => {

        try {

            const id = req.params.id;

            const permissions = req.body?.permissions;

            if (
                !/^[a-f0-9]{64}$/.test(id) ||
                !permissions ||
                typeof permissions !== "object" ||
                Array.isArray(permissions)
            ) {

                return res.status(400).json({
                    message: "Invalid permissions."
                });

            }

            if (
                Object.keys(permissions).length !==
                    trainerPermissionKeys.length ||

                Object.keys(permissions).some(key =>
                    !trainerPermissionKeys.includes(key)
                ) ||

                trainerPermissionKeys.some(key =>
                    typeof permissions[key] !== "boolean"
                )
            ) {

                return res.status(400).json({
                    message: "Invalid permission values."
                });

            }

            const cleanPermissions = Object.fromEntries(

                trainerPermissionKeys.map(key => [

                    key,
                    permissions[key] === true

                ])

            );

            // Member operations require member access.

            if (!cleanPermissions.viewMembers) {

                cleanPermissions.addMembers = false;
                cleanPermissions.editMembers = false;
                cleanPermissions.deleteMembers = false;
                cleanPermissions.collectPayments = false;

                // Current workspace requires View Members.
                cleanPermissions.viewRevenue = false;

            }

            // Team management always remains owner-only.

            cleanPermissions.manageTeam = false;

            const ref = gymJoinRequests.doc(id);

            const result = await store.runTransaction(
                async transaction => {

                    const snapshot =
                        await transaction.get(ref);

                    if (!snapshot.exists) {

                        return { error: 404 };

                    }

                    const record = snapshot.data();

                    if (record.ownerId !== req.uid) {

                        return { error: 403 };

                    }

                    if (record.status !== "approved") {

                        return { error: 409 };

                    }

                    transaction.update(ref, {

                        permissions: cleanPermissions,

                        permissionsUpdatedAt: Date.now(),

                        permissionsUpdatedBy: req.uid

                    });

                    return {

                        success: true,

                        permissions: cleanPermissions

                    };

                }
            );

            if (result.error) {

                return res.status(result.error).json({

                    success: false,

                    message: "Permission update denied."

                });

            }

            res.json(result);

        } catch (error) {

            console.error(
                "Permission update error:",
                error.message
            );

            res.status(500).json({

                success: false,

                message: "Unable to save permissions."

            });

        }

    }
);

/* ==========================================
   GYM OS — TRAINER MEMBER MANAGEMENT
========================================== */

function trainerApiError(status, message) {

    const error = new Error(message);

    error.httpStatus = status;

    return error;

}


/* INDIAN MEMBERSHIP DATE */

function trainerToday() {

    const parts = new Intl.DateTimeFormat("en-GB", {

        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"

    }).formatToParts(new Date());

    const get = type =>
        parts.find(p => p.type === type).value;

    return `${get("year")}-${get("month")}-${get("day")}`;

}
/* GYM OS — PAYMENT BASED MEMBERSHIP STATUS */

function trainerMembershipStatus(
    member,
    payments = [],
    today = trainerToday()
) {

    const remaining = Math.round(
        (
            Date.parse(member.end) -
            Date.parse(today)
        ) / 86400000
    );

    if (!Number.isFinite(remaining) || remaining <= 0) {
        return "Expired";
    }

    if (member.frozen) {
        return "Frozen";
    }

    const payment = payments.find(p =>
        p.memberId === member.id &&
        p.cycleStart === member.start
    );

   if (
    !payment ||
    payment.paymentStatus === "Unpaid" ||
    Number(payment.amount || 0) <= 0 ||
    !Number.isFinite(Number(payment.amount))
) {
    return "Inactive";
}

    if (remaining <= 2) {
        return "Expiring";
    }

    return "Active";
}

function trainerExpiry(start) {

    const date = new Date(start + "T00:00:00Z");

    date.setUTCDate(date.getUTCDate() + 30);

    return date.toISOString().slice(0, 10);

}


/* VALIDATE MEMBER INFORMATION */

function validateTrainerMember(body) {

    const name = typeof body?.name === "string"
        ? body.name.trim()
        : "";

    const phone = typeof body?.phone === "string"
        ? body.phone.trim()
        : "";

    const fee = body?.fee;

    if (
        !name ||
        name.length > 100 ||
        !/^[0-9]{10}$/.test(phone) ||
        typeof fee !== "number" ||
        !Number.isFinite(fee) ||
        fee <= 0 ||
        fee > 1000000
    ) {

        throw trainerApiError(
            400,
            "Invalid member information."
        );

    }

    return { name, phone, fee };

}


/* SECURE WORKSPACE TRANSACTION */

async function trainerMemberTransaction(
    req,
    permissionKey,
    operation
) {

    const code = normalizePublicGymId(
        req.params.code
    );

    if (!/^GYM-[A-F0-9]{8}$/.test(code)) {

        throw trainerApiError(
            400,
            "Invalid Gym ID."
        );

    }

    return store.runTransaction(async transaction => {

        const registry = await transaction.get(
            gymIdRegistry.doc(code)
        );

        if (!registry.exists) {

            throw trainerApiError(
                403,
                "Access denied."
            );

        }

        const ownerId = registry.data().ownerId;

        const requestId = teamCrypto
            .createHash("sha256")
            .update(JSON.stringify([
                ownerId,
                req.uid
            ]))
            .digest("hex");

        const access = await transaction.get(
            gymJoinRequests.doc(requestId)
        );

        const record = access.data();

        if (
            !access.exists ||
            record.ownerId !== ownerId ||
            record.trainerId !== req.uid ||
            record.status !== "approved" ||
            record.permissions?.viewMembers !== true ||
            record.permissions?.[permissionKey] !== true
        ) {

            throw trainerApiError(
                403,
                "Permission denied."
            );

        }

        const workspaceRef = store
            .collection("gymOwners")
            .doc(ownerId);

        const snapshot = await transaction.get(
            workspaceRef
        );

        if (!snapshot.exists) {

            throw trainerApiError(
                404,
                "Workspace not found."
            );

        }

        const workspace = snapshot.data();

        const data = workspace.data;

        if (
            !data ||
            !Array.isArray(data.members) ||
            !Array.isArray(data.payments) ||
            !Array.isArray(data.attendance)
        ) {

            throw trainerApiError(
                409,
                "Invalid workspace records."
            );

        }

       /* MT.5 — Capture successful staff operations */

const previousMember = permissionKey === "deleteMembers"
    ? data.members.find(m => m.id === req.params.id)
    : null;

const result = operation(data);

const activityTypes = {
    addMembers: "member_added",
    editMembers: "member_updated",
    deleteMembers: "member_deleted",
    collectPayments: "payment_collected"
};

const activityType = activityTypes[permissionKey];

if (activityType) {

    const details = {};

    if (permissionKey === "collectPayments") {

        const payment = data.payments.find(
            p => p.id === result.paymentId
        );

        details.paymentId = result.paymentId;
        details.amount = result.amount;
        details.method = result.method;
        details.memberName = payment?.memberName || "";

    } else {

        const member = previousMember ||
            data.members.find(
                m => m.id === result.memberId
            );

        details.memberId = result.memberId;
        details.memberName = member?.name || "";

    }

    writeStaffActivity(
        transaction,
        ownerId,
        requestId,
        req.uid,
        activityType,
        details
    );

}

        transaction.update(workspaceRef, {

            data,

            version: (workspace.version || 0) + 1

        });

        return {

            success: true,

            ...result

        };

    });

}


/* HANDLE API ERRORS */

function trainerMemberError(res, error) {

    if (error.httpStatus) {

        return res.status(error.httpStatus).json({

            success: false,

            message: error.message

        });

    }

    console.error(
        "Trainer member operation:",
        error.message
    );

    return res.status(500).json({

        success: false,

        message: "Unable to update member."

    });

}


/* ==========================================
   ADD MEMBER
========================================== */

app.post(
    "/api/team/workspace/:code/members",
    authenticatedAccount,
    async (req, res) => {

        try {

            const details = validateTrainerMember(
                req.body
            );

            const memberId = req.body?.memberId;

            if (
                typeof memberId !== "string" ||
                !/^[a-f0-9-]{36}$/i.test(memberId)
            ) {

                throw trainerApiError(
                    400,
                    "Invalid member ID."
                );

            }

            const paymentId = teamCrypto.randomUUID();

            const start = trainerToday();

            const result = await trainerMemberTransaction(

                req,

                "addMembers",

                data => {

                    // Prevent duplicate registration
                    // when the same request is retried.

                    if (
                        data.members.some(
                            m => m.id === memberId
                        )
                    ) {

                        throw trainerApiError(
                            409,
                            "Member already registered."
                        );

                    }

                    const member = {

                        id: memberId,

                        ...details,

                        plan: "Monthly",

                        start,

                        end: trainerExpiry(start),

                        frozen: false

                    };
                      /* MT.4 — Track member creator */

member.addedBy = req.uid;

member.addedByRole = "trainer";

member.addedAt = new Date().toISOString();
                    data.members.push(member);

                    // Automatic pending membership payment.

                    data.payments.push({

                        id: paymentId,

                        memberId: member.id,

                        cycleStart: member.start,

                        cycleEnd: member.end,

                        dueAmount: member.fee,

                        amount: 0,

                        method: "Pending",

                        date: start,

                        paidAt: "",

                        paymentStatus: "Unpaid"

                    });

                    return {

                        memberId: member.id

                    };

                }

            );

            res.status(201).json(result);

        } catch (error) {

            trainerMemberError(res, error);

        }

    }
);


/* ==========================================
   EDIT MEMBER
========================================== */

app.patch(
    "/api/team/workspace/:code/members/:id",
   authenticatedAccount,
    async (req, res) => {

        try {

            const details = validateTrainerMember(
                req.body
            );

            const result = await trainerMemberTransaction(

                req,

                "editMembers",

                data => {

                    const member = data.members.find(

                        m => m.id === req.params.id

                    );

                    if (!member) {

                        throw trainerApiError(
                            404,
                            "Member not found."
                        );

                    }

                    const expected = req.body.expected;

                    if (
                        !expected ||
                        expected.name !== member.name ||
                        expected.phone !== member.phone ||
                        expected.fee !== Number(member.fee || 0) ||
                        expected.start !== member.start ||
                        expected.end !== member.end
                    ) {

                        throw trainerApiError(
                            409,
                            "Member was updated. Refresh and try again."
                        );

                    }

                    member.name = details.name;

                    member.phone = details.phone;

                    member.fee = details.fee;

                    const payment = data.payments.find(

                        p => p.memberId === member.id &&

                            p.cycleStart === member.start

                    );

                    // Update only the current unpaid fee.

                    if (
                        payment &&
                        payment.paymentStatus === "Unpaid"
                    ) {

                        payment.dueAmount = member.fee;

                    }

                    return {

                        memberId: member.id

                    };

                }

            );

            res.json(result);

        } catch (error) {

            trainerMemberError(res, error);

        }

    }
);


/* ==========================================
   DELETE MEMBER
========================================== */

app.delete(
    "/api/team/workspace/:code/members/:id",
    authenticatedAccount,
    async (req, res) => {

        try {

            const result = await trainerMemberTransaction(

                req,

                "deleteMembers",

                data => {

                    const member = data.members.find(

                        m => m.id === req.params.id

                    );

                    if (!member) {

                        throw trainerApiError(
                            404,
                            "Member not found."
                        );

                    }

                    // Preserve confirmed payment history.

                    data.payments.forEach(payment => {

                        if (
                            payment.memberId === member.id &&
                            payment.paymentStatus !== "Unpaid"
                        ) {

                            payment.memberName = member.name;

                            payment.memberPhone = member.phone;

                            payment.memberDeleted = true;

                        }

                    });

                    // Remove only unpaid payment records.

                    data.payments = data.payments.filter(

                        p => p.memberId !== member.id ||

                            p.paymentStatus !== "Unpaid"

                    );

                    // Preserve attendance history.

                    data.attendance.forEach(record => {

                        if (record.memberId === member.id) {

                            record.memberName = member.name;

                            record.memberDeleted = true;

                        }

                    });

                    data.members = data.members.filter(

                        m => m.id !== member.id

                    );

                    return {

                        memberId: member.id

                    };

                }

            );

            res.json(result);

        } catch (error) {

            trainerMemberError(res, error);

        }

    }
);

/* ==========================================
   GYM OS — TRAINER PAYMENT COLLECTION
========================================== */

app.post(

    "/api/team/workspace/:code/payments/:id/collect",

   authenticatedAccount,

    async (req, res) => {

        try {

            const method = req.body?.method;

            const reference = String(
                req.body?.reference || ""
            ).trim();

            const expectedAmount =
                req.body?.expectedAmount;

            if (
                !["Cash", "UPI"].includes(method) ||
                req.body?.confirmed !== true ||
                typeof expectedAmount !== "number" ||
                !Number.isFinite(expectedAmount) ||
                expectedAmount <= 0 ||
                reference.length > 100
            ) {

                throw trainerApiError(
                    400,
                    "Invalid payment details."
                );

            }

            const result = await trainerMemberTransaction(

                req,

                "collectPayments",

                data => {
/* AUTOMATIC MEMBERSHIP RENEWAL */

if (req.params.id.startsWith("renewal-")) {

    const member = data.members.find(m =>

        `renewal-${m.id}-${m.start}` ===
        req.params.id

    );

    if (!member) {

        throw trainerApiError(
            409,
            "Membership cycle has changed."
        );

    }

    const current = data.payments.find(p =>

        p.memberId === member.id &&
        p.cycleStart === member.start

    );

    if (
        trainerMembershipStatus(
            member,
            data.payments
        ) !== "Expired" ||
        !current ||
        current.paymentStatus === "Unpaid"
    ) {

        throw trainerApiError(
            409,
            "Membership is not eligible for renewal."
        );

    }

    const amount = Number(member.fee);

    if (
        !Number.isFinite(amount) ||
        amount <= 0 ||
        amount !== expectedAmount
    ) {

        throw trainerApiError(
            409,
            "Membership fee changed. Refresh."
        );

    }

    if (method === "UPI") {

        if (!reference) {

            throw trainerApiError(
                400,
                "Enter UPI transaction reference."
            );

        }

        if (data.payments.some(p =>

            String(p.reference || "").trim()
                === reference

        )) {

            throw trainerApiError(
                409,
                "UPI transaction already recorded."
            );

        }

    }

    const start = trainerToday();
    const end = trainerExpiry(start);

    const paymentId = deviceCrypto.randomUUID();

    data.payments.push({

        id: paymentId,
        memberId: member.id,
        memberName: member.name,
        memberPhone: member.phone,

        cycleStart: start,
        cycleEnd: end,

        dueAmount: amount,
        amount: amount,

        method: method,
        paymentStatus: "Paid",

        date: start,
        paidAt: new Date().toISOString(),

        reference: method === "UPI"
            ? reference
            : "",

        type: "Renewal",

        collectedBy: req.uid,
        collectedByEmail: req.ownerEmail,
        collectedByRole: "trainer",
        verificationType: "Manual"

    });

    member.start = start;
    member.end = end;
    member.plan = "Monthly";
    member.frozen = false;

    return {

        paymentId,
        amount,
        method,
        renewed: true

    };

}
                    const payment = data.payments.find(

                        p => p.id === req.params.id

                    );

                    if (!payment) {

                        throw trainerApiError(
                            404,
                            "Payment not found."
                        );

                    }

                    // Prevent duplicate collection.

                    if (
                        payment.paymentStatus !== "Unpaid"
                    ) {

                        throw trainerApiError(
                            409,
                            "Payment already processed."
                        );

                    }

                    const member = data.members.find(

                        m => m.id === payment.memberId

                    );

                    if (
                        !member ||
                        member.start !== payment.cycleStart
                    ) {

                        throw trainerApiError(
                            409,
                            "Membership cycle has changed."
                        );

                    }

                    const amount = Number(
                        payment.dueAmount
                    );

                    if (
                        !Number.isFinite(amount) ||
                        amount <= 0 ||
                        amount !== expectedAmount
                    ) {

                        throw trainerApiError(
                            409,
                            "Payment amount changed. Refresh."
                        );

                    }

                    payment.amount = amount;

                    payment.method = method;

                    payment.paymentStatus = "Paid";

                    payment.date = trainerToday();

                    payment.paidAt =
                        new Date().toISOString();

                    payment.reference = method === "UPI"
                        ? reference
                        : "";

                    payment.memberName = member.name;

                    payment.memberPhone = member.phone;

                    payment.collectedBy = req.uid;

                    payment.collectedByEmail =
                        req.ownerEmail;

                    payment.collectedByRole = "trainer";

                    payment.verificationType = "Manual";

                    return {

                        paymentId: payment.id,

                        amount,

                        method

                    };

                }

            );

            res.json(result);

        } catch (error) {

            trainerMemberError(res, error);

        }

    }

);


/* ==========================================
   GYM OS — TRAINER FINANCIAL REPORT ENGINE
========================================== */

function buildTrainerFinancialReport(data) {

    const members = Array.isArray(data.members)
        ? data.members
        : [];

    const payments = Array.isArray(data.payments)
        ? data.payments
        : [];

    const today = trainerToday();

    const currentMonth = today.slice(0, 7);

    const monthly = {};

    let pending = 0;

    const membership = {

        total: members.length,

        active: 0,

        expiring: 0,

        expired: 0,

        frozen: 0

    };


    /* SAFE FINANCIAL AMOUNT */

    function validAmount(value) {

        const amount = Number(value);

        return Number.isFinite(amount) && amount > 0
            ? amount
            : 0;

    }


    /* MEMBERSHIP STATISTICS */

    members.forEach(member => {

       const memberStatus = trainerMembershipStatus(
    member,
    payments,
    today
);

switch (memberStatus) {

    case "Active":
        membership.active++;
        break;

    case "Expiring":
        membership.expiring++;
        break;

    case "Frozen":
        membership.frozen++;
        break;

    default:
        membership.expired++;
        break;
}


        /* CURRENT PENDING FEES */

        const payment = payments.find(

            p => p.memberId === member.id &&

                p.cycleStart === member.start

        );

        if (
            payment &&
            payment.paymentStatus === "Unpaid"
        ) {

            pending += validAmount(
                payment.dueAmount
            );

        }

    });


    /* CONFIRMED MONTHLY REVENUE */

    payments.forEach(payment => {

        if (
            payment.paymentStatus === "Unpaid"
        ) return;

        const amount = validAmount(
            payment.amount
        );

        if (!amount) return;

        const method = String(
            payment.method || ""
        ).toLowerCase();

        if (method === "pending") return;

        const key = String(
            payment.date || ""
        ).slice(0, 7);

        if (
            !/^\d{4}-(0[1-9]|1[0-2])$/.test(key)
        ) return;

        if (!monthly[key]) {

            monthly[key] = {

                revenue: 0,

                cash: 0,

                upi: 0,

                other: 0,

                transactions: 0

            };

        }

        monthly[key].revenue += amount;

        monthly[key].transactions++;
       
        if (method === "cash") {

            monthly[key].cash += amount;

        } else if (method === "upi") {

            monthly[key].upi += amount;

        } else {

            monthly[key].other += amount;

        }

    });


    /* ROUND CURRENCY VALUES */

    Object.values(monthly).forEach(record => {

        ["revenue", "cash", "upi", "other"]
            .forEach(key => {

                record[key] = Number(
                    record[key].toFixed(2)
                );

            });

    });


    return {

        currentMonth,

        monthly,

        pending: Number(pending.toFixed(2)),

        membership

    };

}


/* ==========================================
   GYM OS — MT.4 STAFF PERFORMANCE
========================================== */

app.get(
    "/api/team/staff/:id/performance",
    owner,
    async (req, res) => {

        try {

            const id = req.params.id;

            if (!/^[a-f0-9]{64}$/.test(id)) {

                return res.sendStatus(400);

            }

            const staffRef =
                gymJoinRequests.doc(id);

            const gymRef = store
                .collection("gymOwners")
                .doc(req.uid);

            const result = await store.runTransaction(
                async transaction => {

                    const staff =
                        await transaction.get(staffRef);

                    if (!staff.exists) {

                        return { error: 404 };

                    }

                    const record = staff.data();

                    if (record.ownerId !== req.uid) {

                        return { error: 403 };

                    }

                    if (
                        !["approved", "suspended"]
                            .includes(record.status)
                    ) {

                        return { error: 403 };

                    }

                    const gym =
                        await transaction.get(gymRef);

                    const data =
                        gym.data()?.data || {};

                    const members =
                        Array.isArray(data.members)
                            ? data.members
                            : [];

                    const payments =
                        Array.isArray(data.payments)
                            ? data.payments
                            : [];

                    const trainerId =
                        record.trainerId;


                    /* MEMBERS ADDED */

                   const trainerMembers = members.filter(member =>
    member.addedBy === trainerId &&
    member.addedByRole === "trainer"
);

const membersAdded = trainerMembers.length;

const memberDetails = trainerMembers.map(member => ({
    id: member.id,
    name: member.name || "Unknown Member",
    phone: member.phone || "",
    joinedAt: member.addedAt || member.start || ""
}));

const paymentDetails = [];

                    /* PAYMENT PERFORMANCE */

                    let cash = 0;

                    let upi = 0;

                    let transactions = 0;

                    for (const payment of payments) {

                        if (
                            payment.collectedBy !== trainerId ||

                            payment.collectedByRole !== "trainer" ||

                            payment.paymentStatus !== "Paid"
                        ) {

                            continue;

                        }

                        const amount =
                            Number(payment.amount);

                        if (
                            !Number.isFinite(amount) ||
                            amount <= 0
                        ) {

                            continue;

                        }

                        const method = String(
                            payment.method || ""
                        ).toLowerCase();

                        if (method === "cash") {

                            cash += Math.round(amount * 100);

                        } else if (method === "upi") {

                            upi += Math.round(amount * 100);

                        } else {

                            continue;

                        }

                                            

                        const paidMember = members.find(
                            m => m.id === payment.memberId
                        );

                        paymentDetails.push({

                            id: payment.id,

                            memberId: payment.memberId,

                            name:
                                paidMember?.name ||
                                payment.memberName ||
                                "Unknown Member",

                            phone:
                                paidMember?.phone ||
                                payment.memberPhone ||
                                "",

                            amount: amount,

                            method: method === "cash"
                                ? "Cash"
                                : "UPI",

                            date:
                                payment.paidAt ||
                                payment.date ||
                                ""

                        });

                    }

                    return {

                        success: true,

                       performance: {

    memberDetails,
    paymentDetails,

    membersAdded,

                            feesCollected:
                                (cash + upi) / 100,

                            cashCollection:
                                cash / 100,

                            upiCollection:
                                upi / 100,

                            transactions

                        }

                    };

                }
            );

            if (result.error) {

                return res.status(result.error).json({

                    success: false,

                    message: "Staff record unavailable."

                });

            }

            res.setHeader("Cache-Control", "no-store");

res.setHeader(
    "X-Gym-Performance-Version",
    "V3"
);



return res.json(result);

        } catch (error) {

            console.error(
                "Staff performance error:",
                error.message
            );

            return res.status(500).json({

                success: false,

                message: "Unable to load staff performance."

            });

        }

    }
);

/* ==========================================
   MT.5 — STAFF ACTIVITY HISTORY API
========================================== */

app.get(
    "/api/team/staff/:id/activity",
    owner,
    async (req, res) => {

        try {

            const id = req.params.id;

            if (!/^[a-f0-9]{64}$/.test(id)) {
                return res.sendStatus(400);
            }

            const staff = await gymJoinRequests
                .doc(id)
                .get();

            if (!staff.exists) {
                return res.sendStatus(404);
            }

            const record = staff.data();

            if (record.ownerId !== req.uid) {
                return res.sendStatus(403);
            }

            const events = gymStaffActivity
                .doc(id)
                .collection("events");

            const snapshot = await events
                .orderBy("createdAt", "desc")
                .limit(100)
                .get();

            const activities = snapshot.docs
                .map(doc => doc.data())
                .filter(event =>
                    event.ownerId === req.uid &&
                    event.staffId === id
                )
                .map(event => ({
                    type: event.type,
                    details: event.details || {},
                    createdAt: event.createdAt
                }));

            const lastActivity = await events
                .where("actorId", "==", record.trainerId)
                .orderBy("createdAt", "desc")
                .limit(1)
                .get();

            const lastActiveAt = lastActivity.empty
                ? null
                : lastActivity.docs[0].data().createdAt;

            return res.json({
                success: true,
                activities,
                lastActiveAt
            });

        } catch (error) {

            console.error(
                "Staff activity error:",
                error.message
            );

            return res.status(500).json({
                success: false,
                message: "Unable to load activity history."
            });

        }

    }
);

/* AD.1 — DEVICE HEARTBEAT API */

app.get(

    "/api/devices/heartbeat",

    authenticatedAccount,

    (req, res) => {

        res.json({

            success: true,

            sessionId: req.deviceSessionId,

            serverTime: Date.now()

        });

    }

);

/* AD.2 — DEVICE LIST API */

app.get("/api/devices", owner, async (req, res) => {

    try {

        const snapshot = await gymDeviceSessions
            .where("ownerId", "==", req.uid)
            .get();

        const devices = snapshot.docs
            .filter(doc => doc.data().status === "active")
            .map(doc => {

                const data = doc.data();

                return {
                    id: doc.id,
                    device: data.device || "Unknown Device",
                    os: data.os || "Unknown",
                    browser: data.browser || "Unknown",
                    loginAt: data.loginAt,
                    lastActiveAt: data.lastActiveAt,
                    current: doc.id === req.deviceSessionId
                };

            });

        devices.sort((a, b) =>
            Number(b.current) - Number(a.current) ||
            b.lastActiveAt - a.lastActiveAt
        );

        return res.json({
            success: true,
            devices,
            total: devices.length
        });

    } catch (error) {

        console.error("Device list error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to load devices."
        });

    }

});

/* ==========================================
   AD.3 — DEVICE SESSION REVOCATION
========================================== */

app.post("/api/devices/revoke", owner, async (req, res) => {

    try {

        const id = String(req.body?.id || "");

        if (!/^[a-f0-9]{64}$/.test(id)) {

            return res.status(400).json({
                success: false,
                message: "Invalid device."
            });

        }

        if (id === req.deviceSessionId) {

            return res.status(400).json({
                success: false,
                message: "Use normal logout for this device."
            });

        }

        const ref = gymDeviceSessions.doc(id);

        const revoked = await store.runTransaction(
            async transaction => {

                const snapshot = await transaction.get(ref);

                if (
                    !snapshot.exists ||
                    snapshot.data().ownerId !== req.uid
                ) {
                    return false;
                }

               transaction.update(ref, {

    status: "revoked",

    revokedAt: Date.now(),

    revokedBy: req.deviceSessionId

});

transaction.set(

    activityRef(req.uid).doc(),

    activityEvent(req, "device_revoked")

);

return true;
            }
        );

        if (!revoked) {

            return res.status(404).json({
                success: false,
                message: "Device not found."
            });

        }

        return res.json({
            success: true
        });

    } catch (error) {

        console.error("Device revoke:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to sign out device."
        });

    }

});


/* SIGN OUT ALL OTHER DEVICES */

app.post("/api/devices/revoke-others", owner,
async (req, res) => {

    try {

        const count = await store.runTransaction(
            async transaction => {

                const snapshot = await transaction.get(
                    gymDeviceSessions.where(
                        "ownerId", "==", req.uid
                    )
                );

                const devices = snapshot.docs.filter(doc =>

                    doc.id !== req.deviceSessionId &&

                    doc.data().status === "active"

                );

                if (devices.length > 450) {

                    throw new Error("Too many device sessions.");

                }

                devices.forEach(doc => {

                    transaction.update(doc.ref, {

                        status: "revoked",

                        revokedAt: Date.now(),

                        revokedBy: req.deviceSessionId

                    });

                });
if (devices.length) {

    transaction.set(

        activityRef(req.uid).doc(),

        activityEvent(
            req,
            "other_devices_revoked",
            {
                count: devices.length
            }
        )

    );

}
                return devices.length;

            }
        );

        return res.json({
            success: true,
            revoked: count
        });

    } catch (error) {

        console.error("Revoke others:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to sign out other devices."
        });

    }

});


/* ==========================================
   NORMAL DEVICE LOGOUT
========================================== */

app.post("/api/devices/logout", authenticatedAccount
,
async (req, res) => {

    try {

        const batch = store.batch();

        batch.update(

            gymDeviceSessions.doc(
                req.deviceSessionId
            ),

            {
                status: "signed_out",

                signedOutAt: Date.now()
            }

        );

        batch.set(

            activityRef(req.uid).doc(),

            activityEvent(req, "logout")

        );

        await batch.commit();

        return res.json({

            success: true

        });

    } catch (error) {

        return res.status(500).json({

            success: false,

            message:
                "Unable to close device session."

        });

    }

});

/* ==========================================
   GYM OS — SERVE FRONTEND
========================================== */

app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
    res.sendFile(
        path.join(__dirname, "public", "index.html")
    );
});
/* ==========================================
   GYM OS — SERVER START
========================================== */
/* ==========================================
   GYM OS — FEEDBACK API
========================================== */

app.post("/api/feedback", owner, async (req, res) => {

    try {

        const {
            category,
            subject,
            description,
            requestId
        } = req.body || {};

        const allowedCategories = [
            "bug",
            "feature",
            "suggestion",
            "other"
        ];

        /* VALIDATE FEEDBACK */

        if (
            !allowedCategories.includes(category) ||
            typeof subject !== "string" ||
            typeof description !== "string" ||
            subject.trim().length < 3 ||
            subject.trim().length > 100 ||
            description.trim().length < 10 ||
            description.trim().length > 1000 ||
            typeof requestId !== "string" ||
            !/^[a-zA-Z0-9-]{20,80}$/.test(requestId)
        ) {

            return res.status(400).json({

                success: false,
                message: "Please enter valid feedback."

            });

        }

        /* GET VERIFIED USER INFORMATION */

        const user = await getAuth().getUser(req.uid);

        /* GENERATE UNIQUE FEEDBACK ID */

        const feedbackId = req.uid + "_" + requestId;

        const feedbackRef = store
            .collection("feedback")
            .doc(feedbackId);

        /* SAVE FEEDBACK WITHOUT DUPLICATES */

        await store.runTransaction(async transaction => {

            const existing = await transaction.get(feedbackRef);

            if (existing.exists) return;

            transaction.set(feedbackRef, {

                feedbackId: feedbackId,

                ownerUid: user.uid,

                ownerName: user.displayName || "Gym Owner",

                ownerEmail: user.email || "",

                category: category,

                subject: subject.trim(),

                description: description.trim(),

                status: "pending",

                createdAt: new Date().toISOString(),

                source: "GYM OS"

            });

        });

        return res.status(200).json({

            success: true,

            feedbackId: feedbackId,

            message: "Feedback submitted successfully."

        });

    } catch (error) {

        console.error("Feedback API Error:", error);

        return res.status(500).json({

            success: false,

            message: "Unable to submit feedback. Please try again."

        });

    }

});
app.listen(process.env.PORT || 3000, "0.0.0.0", () => {

    console.log(
        "GYM OS running on http://localhost:" +
        (process.env.PORT || 3000)
    );

});