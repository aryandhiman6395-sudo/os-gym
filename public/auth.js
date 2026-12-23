/* =====================================================
   GYM OS 5.3 — FIREBASE PERSISTENT AUTHENTICATION
   ===================================================== */

let token = "";
let version = 0;
let busy = false;

let ownerProfile = {
    name: "",
    gymName: "",
    qrImage: ""
};

let ownerAccountEmail = "";

let firebaseAuth = null;
let authWorking = false;
let activeUID = null;
let deviceLogoutWorking = false;
/* ==========================================
   AD.1 — PERSISTENT DEVICE SESSION
========================================== */

function getGymDeviceSession(uid, authTime) {

    const storageKey =
        "gymos_device_session_" + uid;

    let saved = null;

    try {

        saved = JSON.parse(
            localStorage.getItem(storageKey) || "null"
        );

    } catch {}

    if (
        saved &&
        saved.authTime === authTime &&
        /^[a-f0-9]{64}$/.test(saved.key)
    ) {

        return saved.key;

    }

    const bytes = new Uint8Array(32);

    window.crypto.getRandomValues(bytes);

    const sessionKey = Array.from(bytes)

        .map(byte =>
            byte.toString(16).padStart(2, "0")
        )

        .join("");

    localStorage.setItem(

        storageKey,

        JSON.stringify({

            key: sessionKey,

            authTime

        })

    );

    return sessionKey;

}
// GYM OS 6.1 — Session protection

let sessionGeneration = 0;

let sessionController = new AbortController();

function invalidateSession() {

    sessionGeneration++;

    sessionController.abort();

    sessionController = new AbortController();

}

function assertSession(uid, generation) {

    if (
        firebaseAuth?.currentUser?.uid !== uid ||
        sessionGeneration !== generation
    ) {

        throw new Error("Account session changed.");

    }

}
const gate = document.getElementById("gate");
const workspace = document.getElementById("workspace");


/* =====================================================
   AUTHENTICATION MESSAGES
   ===================================================== */

function authMessage(message, success = false) {

    document.getElementById("loginError").textContent =
        success ? "" : message;

    document.getElementById("authSuccess").textContent =
        success ? message : "";

}


function friendlyAuthError(error) {

    const messages = {

        "auth/email-already-in-use":
            "An account already exists with this email.",

        "auth/invalid-email":
            "Enter a valid email address.",

        "auth/invalid-credential":
            "Incorrect email or password.",

        "auth/wrong-password":
            "Incorrect email or password.",

        "auth/user-not-found":
            "Incorrect email or password.",

        "auth/weak-password":
            "Please choose a stronger password.",

        "auth/too-many-requests":
            "Too many attempts. Please try again later.",

        "auth/network-request-failed":
            "Check your internet connection.",

        "auth/user-disabled":
            "This account has been disabled."

    };

    return messages[error.code] ||
        error.message ||
        "Something went wrong.";

}


/* =====================================================
   LOGIN / REGISTER / RESET TABS
   ===================================================== */

function showAuthView(view) {

    const forms = {
        login: "login",
        register: "register",
        reset: "resetPassword",
        googleSetup: "googleSetup"
    };

    if (!forms[view]) return;

    Object.entries(forms).forEach(([key, id]) => {

        const form = document.getElementById(id);

        if (form) {
            form.hidden = key !== view;
        }

    });

    document.getElementById("loginTab")
        .classList.toggle("active", view === "login");

    document.getElementById("registerTab")
        .classList.toggle("active", view === "register");

    document.querySelector("#gate .pa-tabs").hidden =
        view === "googleSetup" || view === "reset";

    authMessage("");

}

async function handleInvalidDeviceSession() {

    if (deviceLogoutWorking) return;

    deviceLogoutWorking = true;

    clearWorkspace();

    try {

        await firebaseAuth.signOut();

        showAuthView("login");

        authMessage(
            "Your device session has ended. Please sign in again."
        );

    } catch (error) {

        authMessage(
            "Session ended. Please reload and sign in again."
        );

    } finally {

        deviceLogoutWorking = false;

    }

}
async function secureRequest(

    url,
    method = "GET",
    body

) {

    const user = firebaseAuth?.currentUser;

    if (!user || !user.emailVerified) {
        throw new Error("Please sign in with a verified account.");
    }

    const requestUID = user.uid;
    const generation = sessionGeneration;
    const signal = sessionController.signal;

    if (activeUID && activeUID !== requestUID) {
        throw new Error("Account session changed.");
    }

    if (method !== "GET" && !activeUID) {
        throw new Error("Workspace is not ready.");
    }

    const requestBody = body === undefined
        ? undefined
        : JSON.stringify(body);

    const tokenResult = await user.getIdTokenResult();

const requestToken = tokenResult.token;

assertSession(requestUID, generation);

const deviceSession = getGymDeviceSession(

    requestUID,

    tokenResult.claims.auth_time

);

token = requestToken;

    const response = await fetch(url, {

        method,
        signal,
        cache: "no-store",

        headers: {

    Authorization: "Bearer " + requestToken,

    "Content-Type": "application/json",

    "X-Gym-Session": deviceSession

},
        body: requestBody

    });

    assertSession(requestUID, generation);

   if (response.status === 401) {

    const failure = await response.json()
        .catch(() => ({}));

    assertSession(requestUID, generation);

    await handleInvalidDeviceSession();

    throw new Error(
        "Session invalid. Please sign in again."
    );

}

    if (response.status === 403) {
        throw new Error("Access denied.");
    }

    if (response.status === 409) {
        throw new Error("Records were updated on another device.");
    }

    if (!response.ok) {
        throw new Error(
            "Cloud request failed (" + response.status + ")"
        );
    }

    const result = await response.json();

    assertSession(requestUID, generation);

    return result;

}


async function api(method = "GET", body) {

    return secureRequest("/api/data", method, body);

}


async function profileAPI(method = "GET", body) {

    return secureRequest("/api/profile", method, body);

}


/* =====================================================
   OWNER HEADER
   ===================================================== */

function updateOwnerHeader() {

    const name = ownerProfile.name || "Owner";

    document.getElementById("ownerDisplayName")
        .textContent = name;

    document.getElementById("ownerAvatar")
        .textContent = name.charAt(0).toUpperCase();

}


/* =====================================================
   CLEAR PRIVATE WORKSPACE
   ===================================================== */

function clearWorkspace() {
    if (typeof window.closeTrainerWorkspace === "function") {

    window.closeTrainerWorkspace();

}
    invalidateSession();

workspace.hidden = true;
workspace.inert = true;
    activeUID = null;

    token = "";

    version = 0;

    ownerAccountEmail = "";

    ownerProfile = {

        name: "",
        gymName: "",
        qrImage: ""

    };

    db = {

        members: [],
        payments: [],
        attendance: [],
        expenses: [],
        trainers: [],
        equipment: [],
        enquiries: []

    };

    const dialog = document.getElementById("modal");

    if (dialog?.open) dialog.close();

    document.getElementById("app").innerHTML = "";

    document.getElementById("fields").innerHTML = "";

    updateOwnerHeader();

    workspace.hidden = true;

    gate.hidden = false;

}


/* =====================================================
   LOAD PRIVATE GYM WORKSPACE
   ===================================================== */


async function openOwnerWorkspace(user, startup) {

    const uid = user.uid;
    const generation = sessionGeneration;

    if (!user.emailVerified) {

        throw new Error(
            "Verify your email address first."
        );

    }

    assertSession(uid, generation);

    const { profile, cloud } =
        startup || await secureRequest("/api/bootstrap");

    assertSession(uid, generation);

    ownerAccountEmail = user.email;

    ownerProfile = profile;

    db = cloud.data;

    version = cloud.version;

    activeUID = uid;

    updateOwnerHeader();

    page = "Overview";
    query = "";
    filter = "All";
    paymentFilter = "All";
    reportMonth = month();

    render();

    workspace.inert = false;
    workspace.hidden = false;


    gate.hidden = true;

    authMessage("");

}


/* =====================================================
   SAVE PRIVATE CLOUD RECORDS
   ===================================================== */

async function cloudSave() {

    if (busy || !activeUID) return;

    const savingUID = activeUID;

    busy = true;

    workspace.inert = true;

    try {

        const result = await api("PUT", {

            data: db,

            version

        });

        if (activeUID !== savingUID) return;

        version = result.version;

        render();

    } catch (error) {

        if (activeUID !== savingUID) return;

        alert(
            error.message +
            ". Reloading saved cloud records."
        );

        try {

            const cloud = await api("GET");

            if (activeUID !== savingUID) return;

            db = cloud.data;

            version = cloud.version;

            render();

        } catch {

            location.reload();

        }

    } finally {

        busy = false;

        workspace.inert = false;

    }

}


/* =====================================================
   FORM LOADING STATE
   ===================================================== */

function setFormLoading(form, loading) {

    authWorking = loading;

    document.querySelectorAll("#gate button")
        .forEach(button => {

            button.disabled = loading;

        });

    const button = form.querySelector(
        'button[type="submit"]'
    );

    if (!button) return;

    if (loading) {

        button.dataset.originalText =
            button.textContent.trim();

        button.textContent = "Please wait...";

    } else {

        button.textContent =
            button.dataset.originalText || "Continue";

    }

}

/* =====================================================
   PERMANENT ACCOUNT SETUP
   ===================================================== */

async function initializeNewAccount(user, name, gymName, details = {}) {

   const idToken = await user.getIdToken();

    const response = await fetch(
        "/api/account/initialize",
        {

            method: "POST",

            cache: "no-store",

            headers: {

                "Content-Type": "application/json",

                Authorization: "Bearer " + idToken

            },

            body: JSON.stringify({
    name,
    gymName,
    ...details
})

        }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {

        throw new Error(

            result.message ||
            "Unable to create gym workspace."

        );

    }

    return result;

}

/* =====================================================
   CREATE NEW ACCOUNT
   ===================================================== */

document.getElementById("register").onsubmit =
async function (event) {

    event.preventDefault();

    if (!firebaseAuth || authWorking) return;

    const form = event.target;

    const firstName = form.firstName.value.trim();
const lastName = form.lastName.value.trim();

const name = `${firstName} ${lastName}`.trim();

const state = form.state.value.trim();
const city = form.city.value.trim();
const contact = form.contact.value.trim();
    const gymName = form.gymName.value.trim();

    const email = form.email.value.trim().toLowerCase();

    const password = form.password.value;

    const confirmPassword = form.confirmPassword.value;

    authMessage("");

   if (!firstName || !lastName || !gymName || !state || !city) {
    return authMessage("Please complete all profile details.");
}

if (!/^[6-9][0-9]{9}$/.test(contact)) {
    return authMessage("Enter a valid 10-digit contact number.");
}

    if (password.length < 8) {

        return authMessage(
            "Password must contain at least 8 characters."
        );

    }

    if (password !== confirmPassword) {

        return authMessage("Passwords do not match.");

    }

    setFormLoading(form, true);

    try {

        const result =
            await firebaseAuth
                .createUserWithEmailAndPassword(
                    email,
                    password
                );

        const user = result.user;

        await user.updateProfile({

            displayName: name

        });

        // Permanently create the owner's cloud workspace.

await initializeNewAccount(
    user,
    name,
    gymName,
    {
        firstName,
        lastName,
        state,
        city,
        contact
    }
);

        await user.sendEmailVerification();
        

        await firebaseAuth.signOut();

        form.reset();

        showAuthView("login");

        document.getElementById("login")
            .email.value = email;

        authMessage(

            "Account created! Verify your email using " +
            "the link sent to your inbox, then sign in.",

            true

        );

    } catch (error) {

        if (firebaseAuth.currentUser) {

            await firebaseAuth.signOut().catch(() => {});

        }

        authMessage(friendlyAuthError(error));

    } finally {

        setFormLoading(form, false);

    }

};


/* =====================================================
   INITIALIZE OWNER PROFILE
   ===================================================== */

/* =====================================================
   LOAD OR RECOVER PERMANENT OWNER PROFILE
   ===================================================== */

/* ==========================================
   LG.2 — GOOGLE AUTHENTICATION
========================================== */

function isGoogleAccount(user) {

    return user.providerData.some(
        provider => provider.providerId === "google.com"
    );

}

function openGoogleSetup(user) {

    const form =
        document.getElementById("googleSetup");

    form.reset();

    const fullName = String(
        user.displayName || ""
    ).trim();

    const parts = fullName.split(/\s+/);

    form.firstName.value =
        (parts.shift() || "").slice(0, 40);

    form.lastName.value =
        parts.join(" ").slice(0, 39);

    document.getElementById("googleAccountName")
        .textContent = fullName || "Google Account";

    document.getElementById("googleAccountEmail")
        .textContent = user.email || "";

    document.getElementById("googleAvatar")
        .textContent =
            (fullName.charAt(0) || "G").toUpperCase();

    form.dataset.uid = user.uid;

    showAuthView("googleSetup");

}

async function continueGoogleAccount(user) {

    if (!user.emailVerified) {

        throw new Error(
            "Please use a verified Google account."
        );

    }

    const startup = await secureRequest(
        "/api/bootstrap"
    );

    if (startup.profile.name) {

        await openOwnerWorkspace(user, startup);

        return;

    }

    openGoogleSetup(user);

}

async function signInWithGoogle() {

    if (!firebaseAuth || authWorking) return;

    authMessage("");

    authWorking = true;

    const buttons =
        document.querySelectorAll("#gate button");

    buttons.forEach(button => {
        button.disabled = true;
    });

    try {

        const provider =
            new firebase.auth.GoogleAuthProvider();

        provider.setCustomParameters({

            prompt: "select_account"

        });

        const result =
            await firebaseAuth.signInWithPopup(provider);

        await result.user.reload();

        await continueGoogleAccount(result.user);

    } catch (error) {

        if (firebaseAuth.currentUser && !activeUID) {

            clearWorkspace();

            await firebaseAuth.signOut()
                .catch(() => {});

        }

        showAuthView("login");

        if (
            error.code ===
            "auth/account-exists-with-different-credential"
        ) {

            authMessage(
                "An account already exists. " +
                "Please sign in using your original method."
            );

        } else if (
            error.code === "auth/popup-closed-by-user"
        ) {

            authMessage("Google sign-in cancelled.");

        } else {

            authMessage(friendlyAuthError(error));

        }

    } finally {

        authWorking = false;

        buttons.forEach(button => {
            button.disabled = false;
        });

    }

}

document.getElementById("googleLogin").onclick =
    signInWithGoogle;

document.getElementById("googleRegister").onclick =
    signInWithGoogle;


/* GOOGLE PROFILE FORM */

document.getElementById("googleSetup").onsubmit =
async function (event) {

    event.preventDefault();

    if (authWorking) return;

    const form = event.currentTarget;

    const user = firebaseAuth?.currentUser;

    if (
        !user ||
        !user.emailVerified ||
        !isGoogleAccount(user) ||
        user.uid !== form.dataset.uid
    ) {

        return authMessage(
            "Please sign in with Google again."
        );

    }

    const generation = sessionGeneration;

    const firstName = form.firstName.value.trim();
    const lastName = form.lastName.value.trim();

    const name = `${firstName} ${lastName}`.trim();

    const gymName = form.gymName.value.trim();
    const contact = form.contact.value.trim();
    const state = form.state.value.trim();
    const city = form.city.value.trim();

    if (
        !firstName ||
        !lastName ||
        !gymName ||
        !state ||
        !city
    ) {

        return authMessage(
            "Please complete all profile details."
        );

    }

    if (!/^[6-9][0-9]{9}$/.test(contact)) {

        return authMessage(
            "Enter a valid 10-digit mobile number."
        );

    }

    setFormLoading(form, true);

    authMessage("");

    try {

        assertSession(user.uid, generation);

        // Confirm the session is still authorized.

        const existing = await profileAPI();

        assertSession(user.uid, generation);

        if (!existing.name) {

            await initializeNewAccount(

                user,

                name,

                gymName,

                {
                    firstName,
                    lastName,
                    contact,
                    state,
                    city
                }

            );

        }

        assertSession(user.uid, generation);

        await openOwnerWorkspace(user);

        form.reset();

    } catch (error) {

        authMessage(friendlyAuthError(error));

    } finally {

        setFormLoading(form, false);

    }

};


/* CANCEL GOOGLE SETUP */

document.getElementById("googleSetupCancel").onclick =
async function () {

    if (authWorking) return;

    authWorking = true;

    try {

        clearWorkspace();

        await firebaseAuth.signOut();

        document.getElementById("googleSetup").reset();

        showAuthView("login");

    } catch (error) {

        authMessage(friendlyAuthError(error));

    } finally {

        authWorking = false;

    }

};

async function initializeOwnerProfile(user) {

    const startup = await secureRequest(
        "/api/bootstrap"
    );

    const profile = startup.profile;

    const key = "gym-registration-" + user.uid;

    // Existing owner account

    if (profile.name) {

        localStorage.removeItem(key);

        return startup;

    }

    // Recover older account details

    let registration = {};

    try {

        registration = JSON.parse(
            localStorage.getItem(key) || "{}"
        );

    } catch {}

    const name = String(

        registration.name ||
        user.displayName ||
        "Owner"

    ).trim().slice(0, 80);

    const gymName = String(

        registration.gymName || ""

    ).trim().slice(0, 100);

    await initializeNewAccount(

        user,
        name,
        gymName

    );

    const recovered = await secureRequest(
        "/api/bootstrap"
    );

    const savedProfile = recovered.profile;

    if (!savedProfile.name) {

        throw new Error(

            "Your owner profile is incomplete. " +
            "Please contact support."

        );

    }

    localStorage.removeItem(key);

    return recovered;

}

/* =====================================================
   LOGIN
   ===================================================== */

document.getElementById("login").onsubmit =
async function (event) {

    event.preventDefault();

    if (!firebaseAuth || authWorking) return;

    const form = event.target;

    const email = form.email.value.trim();

    const password = form.password.value;

    authMessage("");

    setFormLoading(form, true);

    try {

        const result =

            await firebaseAuth.signInWithEmailAndPassword(

                email,

                password

            );

        const user = result.user;

        await user.reload();

        if (!user.emailVerified) {

            try {

                await user.sendEmailVerification();

                authMessage(

                    "Please verify your email. " +
                    "A new verification link has been sent."

                );

            } catch {

                authMessage(

                    "Email not verified. Check your inbox " +
                    "or try again later."

                );

            }

            await firebaseAuth.signOut();

            return;

        }

       const startup = await initializeOwnerProfile(user);

await openOwnerWorkspace(user, startup);

form.reset();
    } catch (error) {

        authMessage(friendlyAuthError(error));

    } finally {

        setFormLoading(form, false);

    }

};


/* =====================================================
   FORGOT PASSWORD
   ===================================================== */

document.getElementById("resetPassword").onsubmit =
async function (event) {

    event.preventDefault();

    if (!firebaseAuth || authWorking) return;

    const form = event.target;

    const email = form.email.value.trim();

    setFormLoading(form, true);

    try {

        await firebaseAuth.sendPasswordResetEmail(email);

        authMessage(

            "If an account exists with this email, " +
            "a password reset link will be sent.",

            true

        );

    } catch (error) {

        if (error.code === "auth/user-not-found") {

            authMessage(

                "If an account exists with this email, " +
                "a password reset link will be sent.",

                true

            );

        } else {

            authMessage(friendlyAuthError(error));

        }

    } finally {

        setFormLoading(form, false);

    }

};


/* =====================================================
   SECURE SIGN OUT
   ===================================================== */

async function signOutOwner() {

    if (deviceLogoutWorking) return;

    if (busy) {

        return alert(
            "Please wait until saving is complete."
        );

    }

    if (!(await gymLogoutConfirm())) {
    return;
}

if (deviceLogoutWorking || busy) return;

    deviceLogoutWorking = true;

    let cloudClosed = false;

    try {

        if (navigator.onLine && activeUID) {

            try {

                const result = await secureRequest(

                    "/api/devices/logout",

                    "POST"

                );

                cloudClosed =
                    result.success === true;

            } catch (error) {

                console.warn(
                    "Cloud logout unavailable:",
                    error.message
                );

            }

        }

        if (!cloudClosed) {

            const proceed = confirm(

                "Cloud session could not be closed. " +

                "Sign out locally anyway?\n\n" +

                "You may need to remove this device " +

                "from Active Devices later."

            );

            if (!proceed) return;

        }

        clearWorkspace();

        await firebaseAuth.signOut();

        location.reload();

    } catch (error) {

        clearWorkspace();

        authMessage(
            "Unable to complete sign out. Please try again."
        );

    } finally {

        deviceLogoutWorking = false;

    }

}

/* =====================================================
   FIREBASE INITIALIZATION & AUTO LOGIN
   ===================================================== */

async function startFirebaseAuth() {

    const buttons = document.querySelectorAll("#gate button");

    buttons.forEach(button => button.disabled = true);

    try {

        const response = await fetch("/api/config");

        if (!response.ok) {

            throw new Error("Unable to load Firebase configuration.");

        }

        const config = await response.json();

       firebase.initializeApp({

    apiKey: config.apiKey,

    authDomain: config.authDomain

});

        firebaseAuth = firebase.auth();

        // Keep the account signed in across browser restarts.

        await firebaseAuth.setPersistence(

            firebase.auth.Auth.Persistence.LOCAL

        );

        firebaseAuth.onAuthStateChanged(async user => {

           if (authWorking) {

    if (activeUID && activeUID !== user?.uid) {

        clearWorkspace();

    }

    return;

}

           if (!user) {

    clearWorkspace();

    return;

}

            if (activeUID === user.uid) return;

            try {

                clearWorkspace();

                await user.reload();

                if (!user.emailVerified) {

                    await firebaseAuth.signOut();

                    authMessage("Please verify your email first.");

                    return;

                }

              if (isGoogleAccount(user)) {

    await continueGoogleAccount(user);

} else {

    const startup = await initializeOwnerProfile(user);

    await openOwnerWorkspace(user, startup);

}
            } catch (error) {

                clearWorkspace();

                authMessage(friendlyAuthError(error));

            }

        });

    } catch (error) {

        authMessage(friendlyAuthError(error));

    } finally {

        buttons.forEach(button => button.disabled = false);

    }

}

startFirebaseAuth();
/* =====================================================
   GYM OS 5.6 — AUTOMATIC CLOUD SYNCHRONIZATION
   ===================================================== */

let syncInProgress = false;

const CLOUD_SYNC_INTERVAL = 10000;


/* CHECK WHETHER SYNCHRONIZATION IS SAFE */

function canSyncCloud() {

    const user = firebaseAuth?.currentUser;

    const modal = document.getElementById("modal");

    const focusedElement = document.activeElement;

    const isEditing = focusedElement?.matches(
        "input, textarea, select, [contenteditable='true']"
    );

    return Boolean(

        user &&

        user.emailVerified &&

        activeUID &&

        user.uid === activeUID &&

        !workspace.hidden &&

        !workspace.inert &&

        !busy &&

        !authWorking &&

        !syncInProgress &&

        !modal?.open &&

        !isEditing &&

        !document.hidden &&

        page !== "Settings"

    );

}


/* FETCH LATEST CLOUD RECORDS */

async function syncCloudRecords() {

    if (!canSyncCloud()) return;

    const syncingUID = activeUID;

    const startingVersion = version;

    syncInProgress = true;

    try {

        const cloud = await api("GET");


        // Prevent stale account responses.

        if (

            activeUID !== syncingUID ||

            firebaseAuth.currentUser?.uid !== syncingUID

        ) {

            return;

        }


        // Do not interrupt local saving or editing.

        const modal = document.getElementById("modal");

        const isEditing = document.activeElement?.matches(
            "input, textarea, select, [contenteditable='true']"
        );

        if (

            busy ||

            authWorking ||

            workspace.hidden ||

            workspace.inert ||

            modal?.open ||

            isEditing ||

            document.hidden ||

            page === "Settings" ||

            version !== startingVersion

        ) {

            return;

        }


        // Update only when newer records exist.

        if (

            Number.isInteger(cloud.version) &&

            cloud.version > version

        ) {

            db = cloud.data;

            version = cloud.version;

            render();

            console.log(
                "GYM OS: Cloud records synchronized."
            );

        }

    } catch (error) {

        console.warn(
            "Cloud synchronization:",
            error.message
        );

    } finally {

        syncInProgress = false;

    }

}


/* AUTOMATIC BACKGROUND CHECK WHILE PAGE IS VISIBLE */

setInterval(

    syncCloudRecords,

    CLOUD_SYNC_INTERVAL

);


/* SYNC WHEN USER RETURNS TO WEBSITE */

document.addEventListener(

    "visibilitychange",

    () => {

        if (!document.hidden) {

            syncCloudRecords();

        }

    }

);


/* SYNC WHEN INTERNET CONNECTION RETURNS */

window.addEventListener(

    "online",

    syncCloudRecords

);


/* SYNC WHEN BROWSER WINDOW BECOMES ACTIVE */

window.addEventListener(

    "focus",

    syncCloudRecords

);
/* CLOUD CONNECTION INDICATOR */

function updateCloudIndicator() {

    const indicator =
        document.getElementById("cloudSyncStatus");

    if (!indicator) return;

    const online = navigator.onLine;

    indicator.classList.toggle(

        "offline",

        !online

    );

    indicator.querySelector("span:last-child")
        .textContent = online
            ? "Cloud sync"
            : "Offline";

}

window.addEventListener(

    "online",

    updateCloudIndicator

);

window.addEventListener(

    "offline",

    updateCloudIndicator

);

updateCloudIndicator();
/* =====================================
   GYM OS — ONE TIME INTRO CONTROLLER
===================================== */

let gymIntroPlaying = false;

function playGymIntro(uid, force = false) {

    const intro = document.getElementById("gymIntro");

    if (!intro || !uid || gymIntroPlaying) return;

    const key = "gymos_intro_seen_" + uid;

    try {

        if (!force && sessionStorage.getItem(key)) {
            return;
        }

        sessionStorage.setItem(key, "true");

    } catch (error) {

        console.warn("Intro storage unavailable.");

        const navigation =
            performance.getEntriesByType("navigation")[0];

        if (!force && navigation?.type === "reload") {
            return;
        }
    }

    gymIntroPlaying = true;

    intro.hidden = false;

    intro.classList.add("gym-intro-playing");

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    setTimeout(() => {

        intro.classList.remove("gym-intro-playing");

        intro.hidden = true;

        gymIntroPlaying = false;

    }, reducedMotion ? 100 : 400);

}
/* =====================================
   LOGIN ERROR ANIMATION CONTROLLER
   ===================================== */

(() => {

    const errorBox = document.getElementById("loginError");

    if (!errorBox) return;

    const observer = new MutationObserver(() => {

        if (!errorBox.textContent.trim()) return;

        errorBox.classList.remove("login-error-fade");

        void errorBox.offsetWidth;

        errorBox.classList.add("login-error-fade");

    });

    observer.observe(errorBox, {
        childList: true,
        characterData: true,
        subtree: true
    });

})();
/* AUTH SUCCESS FADE CONTROLLER */

(() => {

    const successBox = document.getElementById("authSuccess");

    if (!successBox) return;

    const observer = new MutationObserver(() => {

        if (!successBox.textContent.trim()) return;

        successBox.classList.remove("login-success-fade");

        void successBox.offsetWidth;

        successBox.classList.add("login-success-fade");

    });

    observer.observe(successBox, {
        childList: true,
        characterData: true,
        subtree: true
    });

})();
/* ==========================================
   AD.1 — DEVICE ACTIVITY HEARTBEAT
========================================== */

let deviceHeartbeatWorking = false;

async function updateDeviceHeartbeat() {

    if (

       deviceHeartbeatWorking ||

deviceLogoutWorking ||

        !activeUID ||

        !firebaseAuth?.currentUser?.emailVerified ||

        firebaseAuth.currentUser.uid !== activeUID ||

        workspace.hidden ||

        document.hidden ||

        authWorking ||

        !navigator.onLine

    ) {

        return;

    }

    deviceHeartbeatWorking = true;

    try {

        await secureRequest(
            "/api/devices/heartbeat"
        );

    } catch (error) {

        console.warn(
            "Device heartbeat:",
            error.message
        );

    } finally {

        deviceHeartbeatWorking = false;

    }

}

setInterval(

    updateDeviceHeartbeat,

    60000

);

document.addEventListener(

    "visibilitychange",

    () => {

        if (!document.hidden) {

            updateDeviceHeartbeat();

        }

    }

);
/* AD.4 — DEVICE RECONNECT VERIFICATION */

window.addEventListener("online", () => {

    updateDeviceHeartbeat();

});

window.addEventListener("focus", () => {

    updateDeviceHeartbeat();

});

/* PREMIUM AUTH — TAB NAVIGATION */

document.getElementById("loginTab").onclick = () => {
    if (!authWorking) showAuthView("login");
};

document.getElementById("registerTab").onclick = () => {
    if (!authWorking) showAuthView("register");
};

document.getElementById("forgotPassword").onclick = () => {
    if (!authWorking) showAuthView("reset");
};

document.getElementById("backToLogin").onclick = () => {
    if (!authWorking) showAuthView("login");
};
/* ==========================================
   GYM OS — MODERN LOGOUT CONFIRMATION
========================================== */

function gymLogoutConfirm() {

    return new Promise((resolve) => {

        if (document.getElementById("gymLogoutDialog")) {
            resolve(false);
            return;
        }

        const dialog = document.createElement("dialog");

        dialog.id = "gymLogoutDialog";
        dialog.setAttribute("aria-labelledby", "gymLogoutTitle");

        dialog.innerHTML = `

            <button type="button"
                class="gl-close"
                aria-label="Close">
                &times;
            </button>

            <div class="gl-icon-area">

                <div class="gl-icon">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round"
                        stroke-linejoin="round">

                        <path d="M10 17l5-5-5-5"/>
                        <path d="M15 12H3"/>
                        <path d="M12 3h7a2 2 0 0 1 2 2v14
                        a2 2 0 0 1-2 2h-7"/>

                    </svg>

                </div>

            </div>

            <h2 id="gymLogoutTitle">Logout?</h2>

            <p class="gl-description">
                You're about to sign out of your account.
                Would you like to continue?
            </p>

            <div class="gl-actions">

                <button type="button"
                    class="gl-cancel" autofocus>
                    Cancel
                </button>

                <button type="button"
                    class="gl-confirm">
                    Logout
                </button>

            </div>

            <div class="gl-security">

                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8">

                    <path d="M12 22s8-4 8-11V5l-8-3-8 3v6
                    c0 7 8 11 8 11z"/>

                    <path d="m9 12 2 2 4-4"/>

                </svg>

                Secure sign out

            </div>

        `;

        document.body.appendChild(dialog);

        function finish(approved) {

            dialog.close();
            dialog.remove();

            resolve(approved);
        }

        dialog.querySelector(".gl-close").onclick =
            () => finish(false);

        dialog.querySelector(".gl-cancel").onclick =
            () => finish(false);

        dialog.querySelector(".gl-confirm").onclick =
            () => finish(true);

        dialog.addEventListener("cancel", (event) => {

            event.preventDefault();
            finish(false);

        });

        try {
            dialog.showModal();
        } catch (error) {
            dialog.remove();
            resolve(false);
        }

    });

}
/* ==========================================
   GYM OS — AUTH DESIGN LAYOUT
   DESIGN ONLY
========================================== */

(function () {

    const registerForm =
        document.getElementById("register");

    const authGate =
        document.getElementById("gate");

    if (!registerForm || !authGate) return;

    function makeAuthRow(firstName, secondName) {

        const firstInput =
            registerForm.querySelector(
                `[name="${firstName}"]`
            );

        const secondInput =
            registerForm.querySelector(
                `[name="${secondName}"]`
            );

        if (!firstInput || !secondInput) return;

        const firstField =
            firstInput.closest("label") ||
            firstInput.parentElement;

        const secondField =
            secondInput.closest("label") ||
            secondInput.parentElement;

        if (
            firstField === secondField ||
            firstField.contains(secondField) ||
            secondField.contains(firstField) ||
            firstField.parentElement !== registerForm ||
            secondField.parentElement !== registerForm
        ) return;

        const row = document.createElement("div");

        row.className = "gym-auth-row";

        firstField.before(row);

        row.appendChild(firstField);
        row.appendChild(secondField);

    }

    /* FIRST NAME + LAST NAME */

    makeAuthRow("firstName", "lastName");

    /* STATE + CITY */

    makeAuthRow("state", "city");

    /* PASSWORD + CONFIRM PASSWORD */

    makeAuthRow("password", "confirmPassword");

    /* RESET SCROLL WHEN SWITCHING AUTH TABS */

    const observer = new MutationObserver(() => {

        authGate.scrollTop = 0;

    });

    [
        "login",
        "register",
        "resetPassword",
        "googleSetup"

    ].forEach(id => {

        const form = document.getElementById(id);

        if (form) {

            observer.observe(form, {
                attributes: true,
                attributeFilter: ["hidden"]
            });

        }

    });

})();
/* GYM OS — MOBILE PASSWORD VISIBILITY */

(function () {

    const mobile = window.matchMedia(
        "(max-width: 767px)"
    );

    function setupPasswordIcons() {

        if (!mobile.matches) return;

        document.querySelectorAll(
            '#gate input[type="password"]'
        ).forEach(input => {

            if (input.closest(".pa-password-wrap")) {
                return;
            }

            const wrapper = document.createElement("div");

            wrapper.className = "pa-password-wrap";

            input.parentNode.insertBefore(wrapper, input);

            wrapper.appendChild(input);

            const button = document.createElement("button");

            button.type = "button";
            button.className = "pa-password-toggle";

            button.setAttribute(
                "aria-label",
                "Show password"
            );

            const eye = `
                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8">
                    <path d="M2 12s4-7 10-7
                        10 7 10 7-4 7-10 7-10-7-10-7z"/>
                    <circle cx="12" cy="12" r="3"/>
                </svg>
            `;

            const eyeOff = `
                <svg viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.8">
                    <path d="M2 12s4-7 10-7
                        10 7 10 7-4 7-10 7-10-7-10-7z"/>
                    <path d="M3 3l18 18"/>
                </svg>
            `;

            button.innerHTML = eye;

            button.addEventListener("click", function () {

                const visible = input.type === "password";

                input.type = visible ? "text" : "password";

                button.innerHTML = visible ? eyeOff : eye;

                button.setAttribute(
                    "aria-label",
                    visible ? "Hide password" : "Show password"
                );

            });

            wrapper.appendChild(button);

        });

    }

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            setupPasswordIcons
        );

    } else {

        setupPasswordIcons();

    }

})();