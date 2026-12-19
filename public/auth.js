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

    document.getElementById("login").hidden =
        view !== "login";

    document.getElementById("register").hidden =
        view !== "register";

    document.getElementById("resetPassword").hidden =
        view !== "reset";

    document.getElementById("loginTab")
        .classList.toggle("active", view === "login");

    document.getElementById("registerTab")
        .classList.toggle("active", view === "register");

    authMessage("");

}


document.getElementById("loginTab").onclick =
    () => showAuthView("login");

document.getElementById("registerTab").onclick =
    () => showAuthView("register");

document.getElementById("forgotPassword").onclick =
    () => showAuthView("reset");

document.getElementById("backToLogin").onclick =
    () => showAuthView("login");


/* =====================================================
   SECURE API REQUESTS
   ===================================================== */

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

    const requestToken = await user.getIdToken();

    assertSession(requestUID, generation);

    token = requestToken;

    const response = await fetch(url, {

        method,
        signal,
        cache: "no-store",

        headers: {

            Authorization: "Bearer " + requestToken,

            "Content-Type": "application/json"

        },

        body: requestBody

    });

    assertSession(requestUID, generation);

    if (response.status === 401) {
        throw new Error("Session invalid. Please sign in again.");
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


async function openOwnerWorkspace(user) {

    const uid = user.uid;
    const generation = sessionGeneration;

    if (!user.emailVerified) {
        throw new Error("Verify your email address first.");
    }

    assertSession(uid, generation);

    const freshToken = await user.getIdToken(true);

    assertSession(uid, generation);

    const profile = await profileAPI();

    assertSession(uid, generation);

    const cloud = await api("GET");

    assertSession(uid, generation);

    ownerAccountEmail = user.email;

    token = freshToken;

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
    playGymIntro(user.uid);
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

    const idToken = await user.getIdToken(true);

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
        playGymIntro(user.uid, true);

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

async function initializeOwnerProfile(user) {

    await user.getIdToken(true);

    const profile = await profileAPI();

    const key = "gym-registration-" + user.uid;


    // Existing account — preserve saved profile.

    if (profile.name) {

        localStorage.removeItem(key);

        return;

    }


    // Recover registration details from older accounts.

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


    // Initialize missing cloud records.

    await initializeNewAccount(

        user,

        name,

        gymName

    );


    // Recover an existing but incomplete profile.

    const savedProfile = await profileAPI();

    if (!savedProfile.name) {

    throw new Error(
        "Your owner profile is incomplete. " +
        "Please contact support."
    );

}

    // Remove obsolete temporary registration data.

    localStorage.removeItem(key);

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

        await initializeOwnerProfile(user);

try {
    sessionStorage.removeItem(
        "gymos_intro_seen_" + user.uid
    );
} catch {}

await openOwnerWorkspace(user);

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

    if (busy) {

        return alert("Please wait until saving is complete.");

    }

    if (!confirm("Sign out of your gym account?")) {

        return;

    }

    try {

        await firebaseAuth.signOut();

        clearWorkspace();

        location.reload();

    } catch (error) {

        alert(friendlyAuthError(error));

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

            apiKey: config.apiKey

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

                await initializeOwnerProfile(user);

                await openOwnerWorkspace(user);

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

    }, reducedMotion ? 200 : 2400);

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