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
let directTrainerSession = null;

function isDirectTrainerSession(code) {

    const session = directTrainerSession;

    return Boolean(

        session &&

        firebaseAuth?.currentUser?.uid === session.uid &&

        firebaseAuth.currentUser.emailVerified &&

        sessionGeneration === session.generation &&

        localStorage.getItem("gymos_entry_role") === "trainer" &&

        session.code === code

    );

}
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

/* GYM OS — SHARE DASHBOARD SESSION CACHE */

const gymShareCache = new Map();
const gymSharePending = new Map();

function clearGymShareCache() {
    gymShareCache.clear();
    gymSharePending.clear();
}

async function gymShareRequest(url, force = false) {

    const uid = activeUID;
    const generation = sessionGeneration;

    if (!uid) {
        throw new Error("Owner session unavailable.");
    }

    const key = uid + ":" + generation + ":" + url;

    if (!force && gymShareCache.has(key)) {

        const cached = gymShareCache.get(key);

       if (Date.now() - cached.time < 30000) {
            return cached.data;
        }
    }

    if (gymSharePending.has(key)) {

        if (!force) {
            return gymSharePending.get(key);
        }

        await gymSharePending.get(key).catch(() => {});
        assertSession(uid, generation);

        return gymShareRequest(url, true);
    }

    const request = secureRequest(url)
        .then(result => {

            assertSession(uid, generation);

            if (result.success === true) {

                gymShareCache.set(key, {
                    data: result,
                    time: Date.now()
                });

            }

            return result;

        })
        .finally(() => {

            gymSharePending.delete(key);

        });

    gymSharePending.set(key, request);

    return request;
}

let sessionGeneration = 0;

let sessionController = new AbortController();

function invalidateSession() {

    clearGymShareCache();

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
const isTrainer =
    localStorage.getItem("gymos_entry_role")
    === "trainer";

const registerForm =
    document.getElementById("register");

[
    "firstName",
    "lastName",
    "gymName",
    "contact",
    "state",
    "city"
].forEach(name => {

    const input = registerForm.elements[name];

    if (!input) return;

    input.disabled = isTrainer;
    input.required = !isTrainer;

    input.closest("label").hidden = isTrainer;

});

registerForm.querySelector(".pa-heading p")
    .textContent = isTrainer
        ? "Create your trainer account."
        : "Start managing your gym smarter.";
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

   const trainerSetupRequest =

    localStorage.getItem("gymos_entry_role") === "trainer" &&

    method === "POST" &&

    [
    "/api/trainer/initialize",
    "/api/team/join",
    "/api/devices/logout"
].includes(url);

const trainerWorkspaceRequest = Boolean(

    directTrainerSession &&

    isDirectTrainerSession(directTrainerSession.code) &&

    url.startsWith(

        "/api/team/workspace/" +

        encodeURIComponent(directTrainerSession.code) +

        "/"

    )

);

if (
    method !== "GET" &&
    !activeUID &&
    !trainerSetupRequest &&
    !trainerWorkspaceRequest
) {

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

    const failure = await response.json()
        .catch(() => ({}));

    assertSession(requestUID, generation);

    const error = new Error(
        failure.message || "Access denied."
    );

    error.code =
        failure.code || "ACCESS_DENIED";

    throw error;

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

/* INVALIDATE TEAM CACHE AFTER CHANGES */

if (
    method !== "GET" &&
    url.startsWith("/api/team/")
) {
    clearGymShareCache();
}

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
/* ==========================================
   GYM OS — SECURE ROLE SWITCHING
========================================== */

window.secureGymRoleChange = async function () {

    if (
        authWorking ||
        busy ||
        deviceLogoutWorking
    ) return false;

    if (!firebaseAuth) {

        alert("Please wait. Authentication is loading.");

        return false;

    }

    const user = firebaseAuth.currentUser;

    if (user) {

        const confirmed = confirm(
            "Changing your role will sign out your current account. Continue?"
        );

        if (!confirmed) return false;

    }

    authWorking = true;

    const buttons = document.querySelectorAll(
        "#gate button"
    );

    buttons.forEach(button => {

        button.disabled = true;

    });

    try {

        stopTrainerApprovalTimer();

       if (user) {

    const result = await secureRequest(
        "/api/devices/logout",
        "POST"
    );

    if (result.success !== true) {

        throw new Error(
            "Unable to close device session."
        );

    }

    await firebaseAuth.signOut();

}

        clearWorkspace();

        localStorage.removeItem(
            "gymos_entry_role"
        );

        localStorage.removeItem(
            "gymos_pending_gym_code"
        );

        return true;

    } catch (error) {

        alert(
            "Unable to change role. " +
            friendlyAuthError(error)
        );

        return false;

    } finally {

        authWorking = false;

        buttons.forEach(button => {

            button.disabled = false;

        });

    }

};

function clearWorkspace() {
    directTrainerSession = null;

stopTrainerApprovalTimer();

const approvalScreen =
    document.getElementById("grsApproval");

if (approvalScreen) {

    approvalScreen.hidden = true;

}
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

    const result =
    startup || await secureRequest("/api/bootstrap");

assertSession(uid, generation);

if (result.accountRole !== "owner") {

    throw new Error(
        "A registered Owner account is required."
    );

}

const { profile, cloud } = result;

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

/* GYM OS — SHARE DASHBOARD PRELOAD */

gymShareRequest("/api/team/share-dashboard")
    .catch(error => {
        console.warn(
            "Share Dashboard preload:",
            error.message
        );
    });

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
    if (
    localStorage.getItem("gymos_entry_role")
    === "trainer"
) {

    const email =
        form.email.value.trim().toLowerCase();

    const password = form.password.value;

    if (password.length < 8) {

        return authMessage(
            "Password must contain at least 8 characters."
        );

    }

    if (password !== form.confirmPassword.value) {

        return authMessage(
            "Passwords do not match."
        );

    }

    setFormLoading(form, true);

    try {

        const result = await firebaseAuth
            .createUserWithEmailAndPassword(
                email,
                password
            );

        await result.user.sendEmailVerification();

        await firebaseAuth.signOut();

        form.reset();

        showAuthView("login");

        document.getElementById("login")
            .email.value = email;

        authMessage(
            "Account created! Verify your email, then login.",
            true
        );

    } catch (error) {

        if (firebaseAuth.currentUser) {

            await firebaseAuth.signOut()
                .catch(() => {});

        }

        authMessage(friendlyAuthError(error));

    } finally {

        setFormLoading(form, false);

    }

    return;

}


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

/* ==========================================
   GYM OS — TRAINER GOOGLE AUTHENTICATION
========================================== */
/* ==========================================
   GYM OS — TRAINER APPROVAL MANAGEMENT
========================================== */

let trainerApprovalTimer = null;
let trainerApprovalChecking = false;

function stopTrainerApprovalTimer() {

    clearInterval(trainerApprovalTimer);

    trainerApprovalTimer = null;

}

/* ==========================================
   DIRECT TRAINER WORKSPACE
========================================== */

async function openDirectTrainerDashboard(membership) {

    const user = firebaseAuth?.currentUser;

    if (
        !user ||
        !user.emailVerified ||
        membership.status !== "approved" ||
        localStorage.getItem("gymos_entry_role") !== "trainer" ||
        localStorage.getItem("gymos_pending_gym_code") !== membership.code
    ) return;

    if (document.getElementById("gtWorkspace")) return;

    if (typeof window.openTrainerWorkspace !== "function") {

        throw new Error("Trainer dashboard is unavailable.");

    }

    const generation = sessionGeneration;

    const result = await secureRequest(

        "/api/team/workspace/" +

        encodeURIComponent(membership.code)

    );

    assertSession(user.uid, generation);

    if (
        localStorage.getItem("gymos_entry_role") !== "trainer" ||
        localStorage.getItem("gymos_pending_gym_code") !== membership.code
    ) return;

    if (
        !result.success ||
        result.permissions?.viewMembers !== true
    ) {

        throw new Error(
            "Your owner has not enabled member access."
        );

    }

    directTrainerSession = {

        uid: user.uid,

        code: membership.code,

        generation

    };

    stopTrainerApprovalTimer();

    await window.openTrainerWorkspace(
        membership.code,
        true
    );

}

/* ==========================================
   GYM OS — TRAINER ACCESS REVOCATION
========================================== */

async function handleTrainerAccessLost(code, gymName) {

    const user = firebaseAuth?.currentUser;

    if (!user) return;

    const uid = user.uid;

    const generation = sessionGeneration;

    directTrainerSession = null;

    stopTrainerApprovalTimer();

    window.closeTrainerWorkspace?.();

    function sessionValid() {

        return (
            firebaseAuth?.currentUser?.uid === uid &&
            sessionGeneration === generation &&
            localStorage.getItem("gymos_entry_role")
                === "trainer" &&
            localStorage.getItem("gymos_pending_gym_code")
                === code
        );

    }

    if (!sessionValid()) return;

    gate.hidden = false;

    showTrainerApproval({

        code,
        name: gymName || "Gym",
        status: "unavailable"

    });

    try {

        const result = await secureRequest(
            "/api/team/my-workspaces"
        );

        if (!sessionValid()) return;

        const membership = result.workspaces.find(
            item => item.code === code
        );

        if (!membership) {

            showTrainerApproval({

                code,
                name: gymName || "Gym",
                status: "revoked"

            });

            return;

        }

        if (membership.status === "approved") {

            showTrainerApproval({

                ...membership,
                status: "unavailable"

            });

            return;

        }

        showTrainerApproval(membership);

    } catch (error) {

        if (!sessionValid()) return;

        document.getElementById(
            "grsApprovalDescription"
        ).textContent =
            "Unable to verify your access. Please check again.";

    }

}

async function showTrainerApproval(membership) {

    const screen =
        document.getElementById("grsApproval");

    if (!screen) return;

    const status = membership.status;

    const titles = {

        pending: "Waiting for Approval",
        approved: "Access Approved",
        rejected: "Request Rejected",
        suspended: "Access Suspended",
        revoked: "Access Removed",
unavailable: "Access Unavailable"

    };

    const descriptions = {

        pending:
            "Your request has been sent to the gym owner.",

        approved:
            "Your gym owner has approved your request.",

        rejected:
            "Your join request was rejected by the gym owner.",

        suspended:
            "Your access has been temporarily suspended.",

       revoked:
    "Your gym access has been removed.",

unavailable:
    "Your workspace access could not be verified. Please check your status."
    };

    document.getElementById(
        "grsApprovalTitle"
    ).textContent = titles[status] || "Gym Access";

    document.getElementById(
        "grsApprovalDescription"
    ).textContent = descriptions[status] || "";

    document.getElementById(
        "grsApprovalGymName"
    ).textContent = membership.name || "Gym";

    document.getElementById(
        "grsApprovalGymCode"
    ).textContent = membership.code;

    document.getElementById(
        "grsApprovalStatus"
    ).textContent = status.charAt(0).toUpperCase()
        + status.slice(1);

    screen.hidden = false;

    stopTrainerApprovalTimer();

    if (status === "approved") {

    try {

        await openDirectTrainerDashboard(membership);

    } catch (error) {

        document.getElementById(
            "grsApprovalDescription"
        ).textContent = error.message;

    }

}
    if (status === "pending" || status === "suspended") {

        trainerApprovalTimer = setInterval(
            checkTrainerApproval,
            30000
        );

    }

}

async function checkTrainerApproval() {

    if (
        trainerApprovalChecking ||
        !firebaseAuth?.currentUser ||
        localStorage.getItem("gymos_entry_role")
            !== "trainer"
    ) return;

    const button =
        document.getElementById("grsCheckStatus");

    const uid = firebaseAuth.currentUser.uid;

    const code = localStorage.getItem(
        "gymos_pending_gym_code"
    );

    trainerApprovalChecking = true;

    button.disabled = true;

    button.textContent = "Checking...";

    try {

        const result = await secureRequest(
            "/api/team/my-workspaces"
        );

        if (
            firebaseAuth.currentUser?.uid !== uid ||
            localStorage.getItem("gymos_entry_role")
                !== "trainer" ||
            localStorage.getItem("gymos_pending_gym_code")
                !== code
        ) return;

        const membership = result.workspaces.find(
            item => item.code === code
        );

        if (membership) {

            showTrainerApproval(membership);

        } else {

            stopTrainerApprovalTimer();

            document.getElementById(
                "grsApprovalDescription"
            ).textContent =
                "Membership not found. Please sign in again.";

        }

    } catch (error) {

        document.getElementById(
            "grsApprovalDescription"
        ).textContent =
            "Unable to check status. Please try again.";

    } finally {

        trainerApprovalChecking = false;

        button.disabled = false;

        button.textContent = "Check Status";

    }

}

document.getElementById("grsCheckStatus")
    ?.addEventListener(
        "click",
        checkTrainerApproval
    );

document.getElementById("grsTrainerSignOut")
    
/* ==========================================
   GYM OS — SECURE TRAINER DEVICE LOGOUT
========================================== */
/* ==========================================
   GYM OS — TRAINER LOGOUT POPUP
========================================== */

function trainerLogoutConfirm(localOnly = false) {

    return new Promise(resolve => {

        if (document.getElementById("gtLogoutDialog")) {
            resolve(false);
            return;
        }

        const workspace =
            document.getElementById("gtWorkspace");

        const theme =
            workspace?.dataset.trainerTheme || "default";

        const dialog = document.createElement("dialog");

        dialog.id = "gtLogoutDialog";
        dialog.dataset.theme = theme;

        dialog.innerHTML = `

            <div class="gtl-panel">

                <button type="button"
                    id="gtLogoutClose"
                    aria-label="Close">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round">

                        <path d="M6 6l12 12M18 6L6 18"/>

                    </svg>

                </button>

                <div class="gtl-icon">

                    <svg viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round"
                        stroke-linejoin="round">

                        <path d="M10 17l5-5-5-5"/>
                        <path d="M15 12H3"/>
                        <path d="M14 3h5a2 2 0 0 1 2 2v14
                                 a2 2 0 0 1-2 2h-5"/>

                    </svg>

                </div>

                <h2 id="gtLogoutTitle">
                    ${localOnly ? "Sign out locally?" : "Logout?"}
                </h2>

                <p id="gtLogoutDescription">

                    ${localOnly
                        ? "Cloud session could not be closed. Do you want to sign out from this device anyway?"
                        : "Are you sure you want to log out of your trainer account?"
                    }

                </p>

                <button type="button"
                    id="gtLogoutConfirm">

                    ${localOnly ? "Sign out locally" : "Logout"}

                </button>

                <button type="button"
                    id="gtLogoutCancel">

                    Cancel

                </button>

            </div>

        `;

        dialog.setAttribute(
            "aria-labelledby",
            "gtLogoutTitle"
        );

        dialog.setAttribute(
            "aria-describedby",
            "gtLogoutDescription"
        );

        document.body.appendChild(dialog);

        let finished = false;

        function finish(value) {

            if (finished) return;

            finished = true;

            dialog.close();
            dialog.remove();

            resolve(value);

        }

        dialog.querySelector("#gtLogoutConfirm")
            .onclick = () => finish(true);

        dialog.querySelector("#gtLogoutCancel")
            .onclick = () => finish(false);

        dialog.querySelector("#gtLogoutClose")
            .onclick = () => finish(false);

        dialog.addEventListener("cancel", event => {

            event.preventDefault();

            finish(false);

        });

        dialog.addEventListener("close", () => {

            finish(false);

        });

        dialog.addEventListener("click", event => {

            if (event.target === dialog) {
                finish(false);
            }

        });

        try {

            dialog.showModal();

            dialog.querySelector("#gtLogoutCancel")
                .focus();

        } catch (error) {

            dialog.remove();
            resolve(false);

        }

    });

}
async function signOutTrainer() {

    if (
        deviceLogoutWorking ||
        authWorking ||
        !firebaseAuth?.currentUser
    ) return;

   const logoutUID = firebaseAuth.currentUser.uid;

if (!(await trainerLogoutConfirm())) return;

if (
    deviceLogoutWorking ||
    authWorking ||
    firebaseAuth.currentUser?.uid !== logoutUID
) return;

    deviceLogoutWorking = true;

    let cloudClosed = false;

    try {

        if (navigator.onLine) {

            try {

                const result = await secureRequest(
                    "/api/devices/logout",
                    "POST"
                );

                cloudClosed =
                    result.success === true;

            } catch (error) {

                console.warn(
                    "Trainer cloud logout:",
                    error.message
                );

            }

        }

        if (!cloudClosed) {

            const proceed = await trainerLogoutConfirm(true);

if (firebaseAuth.currentUser?.uid !== logoutUID) {
    return;
}

            if (!proceed) return;

        }

        authWorking = true;

        stopTrainerApprovalTimer();

       clearWorkspace();

await firebaseAuth.signOut();

resetGymEntryRole();

location.reload();

    } catch (error) {

        clearWorkspace();

        alert(
            "Unable to complete sign out. Please try again."
        );

    } finally {

        authWorking = false;

        deviceLogoutWorking = false;

    }

}

document.getElementById("grsTrainerSignOut")
    ?.addEventListener(
        "click",
        signOutTrainer
    );

function trainerEntryMessage(message) {

    const box = document.getElementById("grsMessage");

    if (box) {
        box.textContent = message;
    }

}

async function continueTrainerAccount(user) {

    if (!user || !user.emailVerified) {

        throw new Error(
            "Please use a verified Google account."
        );

    }

    const code = String(
        localStorage.getItem(
            "gymos_pending_gym_code"
        ) || ""
    ).trim().toUpperCase();

    if (!/^GYM-[A-F0-9]{8}$/.test(code)) {

        trainerEntryMessage(
            "Please enter your Gym ID."
        );

        return;

    }

    trainerEntryMessage("Verifying Gym ID...");

    const result = await secureRequest(
        "/api/team/find/" + encodeURIComponent(code)
    );

    if (result.ownGym) {

        throw new Error(
            "You cannot join your own gym."
        );

    }

    if (!result.found) {

        throw new Error(
            "Gym not found. Check your Gym ID."
        );

    }

    /* Initialize separate trainer profile */

    /* Initialize and verify trainer profile */

const trainerSetup = await secureRequest(
    "/api/trainer/initialize",
    "POST"
);

if (!trainerSetup.profileCompleted) {

    finishGymAuthRestore();

    await new Promise(resolve => {

        showGymTrainerRegistration(

            user,

            async profile => {

                if (
                    firebaseAuth.currentUser?.uid
                    !== user.uid
                ) {

                    throw new Error(
                        "Account session changed."
                    );

                }

                const saved = await secureRequest(

                    "/api/trainer/initialize",

                    "POST",

                    { profile }

                );

                if (
                    !saved.success ||
                    !saved.profileCompleted
                ) {

                    throw new Error(
                        "Unable to complete trainer profile."
                    );

                }

                resolve(saved);

            }

        );

    });

}

    /* Check existing membership */

    const existing = await secureRequest(
        "/api/team/my-workspaces"
    );

    let membership = existing.workspaces.find(
        item => item.code === code
    );

    /* Send request only if not already registered */

    if (!membership) {

        const joined = await secureRequest(
            "/api/team/join",
            "POST",
            { code }
        );

        if (!joined.success) {

            throw new Error(
                "Unable to send join request."
            );

        }

        membership = {
            code,
            name: result.gym.name,
            status: joined.status
        };

    }

    const messages = {

        pending:
            "Request sent to " + membership.name +
            ". Waiting for owner approval.",

        approved:
            "Access approved. Your gym is ready.",

        rejected:
            "Your join request was rejected.",

        suspended:
            "Your gym access is suspended.",

        revoked:
            "Your gym access has been removed."

    };

   await showTrainerApproval(membership);

}

async function signInTrainerWithGoogle(code) {

    if (!firebaseAuth || authWorking) return;

    code = String(code || "")
        .trim()
        .toUpperCase();

    if (!/^GYM-[A-F0-9]{8}$/.test(code)) {

        trainerEntryMessage(
            "Enter a valid Gym ID."
        );

        return;

    }

    localStorage.setItem(
        "gymos_entry_role",
        "trainer"
    );

    localStorage.setItem(
        "gymos_pending_gym_code",
        code
    );

    authWorking = true;

    const buttons = document.querySelectorAll(
        "#gate button"
    );

    buttons.forEach(button => {
        button.disabled = true;
    });

    trainerEntryMessage("Connecting to Google...");

    try {

        let user = firebaseAuth.currentUser;

        if (!user) {

            const provider =
                new firebase.auth.GoogleAuthProvider();

            provider.setCustomParameters({
                prompt: "select_account"
            });

            const result =
                await firebaseAuth.signInWithPopup(
                    provider
                );

            user = result.user;

        }

        await user.reload();

        await continueTrainerAccount(user);

    } catch (error) {

        authMessage(
    friendlyAuthError(error)
);

    } finally {

        authWorking = false;

        buttons.forEach(button => {
            button.disabled = false;
        });

    }

}

window.signInTrainerWithGoogle =
    signInTrainerWithGoogle;

async function signInWithGoogle() {

    if (!firebaseAuth || authWorking) return;

    if (
        localStorage.getItem("gymos_entry_role")
        === "trainer"
    ) {

        return signInTrainerWithGoogle(
            localStorage.getItem(
                "gymos_pending_gym_code"
            )
        );

    }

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
if (
    localStorage.getItem("gymos_entry_role")
    === "trainer"
) {

    await continueTrainerAccount(user);

    form.reset();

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
/* GYM OS — RESET ROLE AFTER LOGOUT */

function resetGymEntryRole() {

    localStorage.removeItem("gymos_entry_role");

    localStorage.removeItem("gymos_pending_gym_code");

    const gate = document.getElementById("gate");

    const roles = document.getElementById("gymRoleSelection");

    const trainer = document.getElementById("gymTrainerEntry");

    const back = document.getElementById("grsAuthBack");

    const input = document.getElementById("grsGymCode");

    const approval = document.getElementById("grsApproval");

    if (gate) gate.dataset.grsView = "roles";

    if (roles) roles.hidden = false;

    if (trainer) trainer.hidden = true;

    if (back) back.hidden = true;

    if (approval) approval.hidden = true;

    if (input) input.value = "";

}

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

resetGymEntryRole();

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
/* GYM OS — PREVENT LOGIN SCREEN FLASH */

function finishGymAuthRestore() {

    document.documentElement.classList.remove(
        "gym-auth-restoring"
    );

    document.getElementById(
        "gymStartupLoader"
    )?.remove();

}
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

           /* NO ACTIVE SESSION — SHOW ROLE SELECTION */

if (!user) {

    clearWorkspace();

    resetGymEntryRole();

    finishGymAuthRestore();

    return;

}

            if (activeUID === user.uid) return;

            try {

                clearWorkspace();

                await user.reload();

                if (!user.emailVerified) {

                    await firebaseAuth.signOut();

                    authMessage("Please verify your email first.");
                    finishGymAuthRestore();

                    return;

                }

              /* TRAINER AUTO LOGIN */

/* TRAINER AUTO LOGIN */

if (
    localStorage.getItem(
        "gymos_entry_role"
    ) === "trainer"
) {

    await continueTrainerAccount(user);

    finishGymAuthRestore();

    return;

}

/* EXISTING OWNER AUTO LOGIN */

if (isGoogleAccount(user)) {

    await continueGoogleAccount(user);

} else {

    const startup = await initializeOwnerProfile(user);

    await openOwnerWorkspace(user, startup);

}

finishGymAuthRestore();

            } catch (error) {

                clearWorkspace();

                finishGymAuthRestore();

                authMessage(friendlyAuthError(error));

            }

        });

    } catch (error) {

        finishGymAuthRestore();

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

const CLOUD_SYNC_INTERVAL = 30000;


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

navigator.onLine &&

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

/* GYM OS — INTERNET RECONNECT SYNC */

window.addEventListener("online", () => {

    syncCloudRecords();

});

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
/* GYM OS — TRAINER REGISTRATION FORM */

function showGymTrainerRegistration(user, onSave) {

    document.getElementById(
        "gymTrainerRegistration"
    )?.remove();

    const screen = document.createElement("section");

    screen.id = "gymTrainerRegistration";

    const svg = path => `
        <svg viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round">
            ${path}
        </svg>
    `;

    const userIcon = svg(`
        <circle cx="12" cy="7" r="4"/>
        <path d="M4 22v-3a8 8 0 0 1 16 0v3"/>
    `);

    const calendarIcon = svg(`
        <rect x="3" y="5" width="18" height="16" rx="3"/>
        <path d="M7 2v6M17 2v6M3 11h18"/>
    `);

    const locationIcon = svg(`
        <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z"/>
        <circle cx="12" cy="10" r="3"/>
    `);

    const lockIcon = svg(`
        <rect x="5" y="10" width="14" height="11" rx="2"/>
        <path d="M8 10V6a4 4 0 0 1 8 0v4"/>
    `);

    const states = [
        "Andhra Pradesh",
        "Arunachal Pradesh",
        "Assam",
        "Bihar",
        "Chhattisgarh",
        "Delhi",
        "Goa",
        "Gujarat",
        "Haryana",
        "Himachal Pradesh",
        "Jharkhand",
        "Karnataka",
        "Kerala",
        "Madhya Pradesh",
        "Maharashtra",
        "Manipur",
        "Meghalaya",
        "Mizoram",
        "Nagaland",
        "Odisha",
        "Punjab",
        "Rajasthan",
        "Sikkim",
        "Tamil Nadu",
        "Telangana",
        "Tripura",
        "Uttar Pradesh",
        "Uttarakhand",
        "West Bengal",
        "Andaman and Nicobar Islands",
        "Chandigarh",
        "Dadra and Nagar Haveli and Daman and Diu",
        "Jammu and Kashmir",
        "Ladakh",
        "Lakshadweep",
        "Puducherry"
    ];

    screen.innerHTML = `
        <div class="gtr-container">

            <div class="gtr-brand">

                <div class="gtr-logo">
                    <svg viewBox="0 0 24 24"
                        width="36"
                        height="36"
                        fill="none"
                        stroke="white"
                        stroke-width="2.5"
                        stroke-linecap="round">
                        <path d="M3 9v6M7 5v14M17 5v14M21 9v6M7 12h10"/>
                    </svg>
                </div>

                <strong>GYM OS</strong>

            </div>

            <div class="gtr-card">

              <h1>Welcome, <span>Trainer</span></h1>

                <p class="gtr-description">
                    Complete your profile to access your dashboard.
                </p>

                <form id="gtrForm">

                    <div class="gtr-fields">

                        <div class="gtr-field">
                            ${userIcon}
                            <label for="gtrName">
                                Full Name *
                            </label>
                            <input id="gtrName"
                                name="name"
                                maxlength="80"
                                placeholder="Enter name"
                                required>
                        </div>

                        <div class="gtr-field">
                            ${calendarIcon}
                            <label for="gtrAge">
                                Age *
                            </label>
                            <input id="gtrAge"
                                name="age"
                                type="number"
                                min="18"
                                max="100"
                                placeholder="Enter age"
                                required>
                        </div>

                        <div class="gtr-field">
                            ${userIcon}
                            <label for="gtrGender">
                                Gender *
                            </label>
                            <select id="gtrGender"
                                name="gender" required>
                                <option value="">
                                    Select gender
                                </option>
                                <option>Male</option>
                                <option>Female</option>
                                <option>Other</option>
                                <option>Prefer not to say</option>
                            </select>
                        </div>

                        <div class="gtr-field">
                            ${locationIcon}
                            <label for="gtrCity">
                                City *
                            </label>
                            <select id="gtrCity" name="city" required>
    <option value="">Select city</option>
</select>
                        </div>

                        <div class="gtr-field">
                            ${locationIcon}
                            <label for="gtrState">
                                State *
                            </label>
                            <select id="gtrState"
                                name="state" required>
                                <option value="">
                                    Select state
                                </option>
                                ${states.map(state => `
                                    <option>${state}</option>
                                `).join("")}
                            </select>
                        </div>

                        <div class="gtr-field gtr-role">
                            ${userIcon}
                            <label>Role</label>
                            <strong>Trainer</strong>
                            ${lockIcon}
                        </div>

                    </div>

                    <button id="gtrSave" type="submit">
                        Save & Continue
                    </button>

                    <div id="gtrError"
                        role="alert"></div>
                        <div class="gtr-security">
    <svg viewBox="0 0 24 24"
         fill="none"
         stroke="currentColor"
         stroke-width="1.8"
         stroke-linecap="round"
         stroke-linejoin="round">
        <path d="M12 3 21 7v5c0 5-9 10-9 10S3 17 3 12V7z"/>
        <path d="m8 12 3 3 5-6"/>
    </svg>

    <span>Secure gym management</span>
</div>

                </form>

            </div>

        </div>
    `;

    document.body.appendChild(screen);
    /* GYM OS — TRAINER CITY STATE CONNECTION */

const trainerCities = {
    "Uttar Pradesh": [
        "Agra", "Aligarh", "Ayodhya", "Bareilly",
        "Bijnor", "Bulandshahr", "Deoband", "Etawah",
        "Ghaziabad", "Gorakhpur", "Greater Noida",
        "Hapur", "Jhansi", "Kanpur", "Lucknow",
        "Mathura", "Meerut", "Moradabad",
        "Muzaffarnagar", "Noida", "Prayagraj",
        "Rampur", "Saharanpur", "Shamli",
        "Sitapur", "Varanasi"
    ],

    "Uttarakhand": [
        "Almora", "Bageshwar", "Chamoli",
        "Dehradun", "Haldwani", "Haridwar",
        "Kashipur", "Kotdwar", "Mussoorie",
        "Nainital", "Pauri", "Pithoragarh",
        "Rishikesh", "Roorkee", "Rudrapur",
        "Tehri", "Uttarkashi"
    ],

    "Delhi": [
        "Delhi", "New Delhi", "Dwarka",
        "Rohini", "Shahdara"
    ],

    "Haryana": [
        "Ambala", "Faridabad", "Gurugram",
        "Hisar", "Karnal", "Kurukshetra",
        "Panipat", "Panchkula", "Rohtak",
        "Sonipat", "Yamunanagar"
    ],

    "Punjab": [
        "Amritsar", "Bathinda", "Jalandhar",
        "Ludhiana", "Mohali", "Pathankot",
        "Patiala", "Hoshiarpur"
    ],

    "Rajasthan": [
        "Ajmer", "Alwar", "Bharatpur",
        "Bikaner", "Jaipur", "Jaisalmer",
        "Jodhpur", "Kota", "Udaipur", "Sikar"
    ],

    "Maharashtra": [
        "Mumbai", "Pune", "Nagpur", "Nashik",
        "Thane", "Navi Mumbai", "Solapur",
        "Kolhapur", "Chhatrapati Sambhajinagar"
    ],

    "Gujarat": [
        "Ahmedabad", "Surat", "Vadodara",
        "Rajkot", "Gandhinagar", "Bhavnagar"
    ],

    "Madhya Pradesh": [
        "Bhopal", "Indore", "Gwalior",
        "Jabalpur", "Ujjain", "Sagar", "Rewa"
    ],

    "Bihar": [
        "Patna", "Gaya", "Bhagalpur",
        "Muzaffarpur", "Darbhanga", "Purnia"
    ],

    "Himachal Pradesh": [
        "Shimla", "Manali", "Solan",
        "Mandi", "Dharamshala", "Kullu"
    ],

    "Karnataka": [
        "Bengaluru", "Mysuru", "Mangaluru",
        "Hubballi", "Belagavi", "Shivamogga"
    ],

    "Tamil Nadu": [
        "Chennai", "Coimbatore", "Madurai",
        "Salem", "Tiruchirappalli", "Tiruppur"
    ],

    "Kerala": [
        "Kochi", "Thiruvananthapuram",
        "Kozhikode", "Thrissur", "Kannur",
        "Kollam", "Alappuzha"
    ],

    "Telangana": [
        "Hyderabad", "Warangal",
        "Karimnagar", "Nizamabad", "Khammam"
    ],

    "Andhra Pradesh": [
        "Visakhapatnam", "Vijayawada",
        "Guntur", "Tirupati", "Kurnool", "Nellore"
    ],

    "West Bengal": [
        "Kolkata", "Howrah", "Siliguri",
        "Durgapur", "Asansol", "Darjeeling"
    ],

    "Odisha": [
        "Bhubaneswar", "Cuttack",
        "Rourkela", "Puri", "Sambalpur"
    ],

    "Jharkhand": [
        "Ranchi", "Jamshedpur", "Dhanbad",
        "Bokaro", "Deoghar", "Hazaribagh"
    ],

    "Chhattisgarh": [
        "Raipur", "Bilaspur", "Durg",
        "Bhilai", "Korba", "Jagdalpur"
    ],

    "Assam": [
        "Guwahati", "Silchar", "Dibrugarh",
        "Jorhat", "Tezpur", "Nagaon"
    ],

    "Goa": [
        "Panaji", "Margao", "Mapusa", "Vasco da Gama"
    ],

    "Arunachal Pradesh": [
        "Itanagar", "Tawang", "Pasighat", "Naharlagun"
    ],

    "Manipur": [
        "Imphal", "Thoubal", "Bishnupur"
    ],

    "Meghalaya": [
        "Shillong", "Tura", "Jowai"
    ],

    "Mizoram": [
        "Aizawl", "Lunglei", "Champhai"
    ],

    "Nagaland": [
        "Kohima", "Dimapur", "Mokokchung"
    ],

    "Sikkim": [
        "Gangtok", "Namchi", "Mangan", "Gyalshing"
    ],

    "Tripura": [
        "Agartala", "Udaipur", "Dharmanagar"
    ],

    "Jammu and Kashmir": [
        "Jammu", "Srinagar", "Anantnag",
        "Baramulla", "Udhampur", "Kathua"
    ],

    "Ladakh": ["Leh", "Kargil"],

    "Chandigarh": ["Chandigarh"],

    "Puducherry": [
        "Puducherry", "Karaikal", "Mahe", "Yanam"
    ],

    "Andaman and Nicobar Islands": [
        "Sri Vijaya Puram", "Diglipur", "Mayabunder"
    ],

    "Dadra and Nagar Haveli and Daman and Diu": [
        "Silvassa", "Daman", "Diu"
    ],

    "Lakshadweep": [
        "Kavaratti", "Agatti", "Minicoy"
    ]
};
/* ADDITIONAL TRAINER CITIES */

const additionalTrainerCities = {

    "Uttar Pradesh": [
        "Amroha", "Baghpat", "Bahraich",
        "Ballia", "Banda", "Basti",
        "Chandausi", "Fatehpur", "Firozabad",
        "Gajraula", "Gonda", "Hardoi",
        "Hathras", "Kannauj", "Kasganj",
        "Khatauli", "Khurja", "Lakhimpur",
        "Mainpuri", "Mawana", "Modinagar",
        "Nagina", "Najibabad", "Nakur",
        "Pilakhua", "Pilibhit", "Raebareli",
        "Sarsawa", "Shahjahanpur",
        "Sultanpur", "Gangoh", "Rampur Maniharan"
    ],

    "Uttarakhand": [
        "Bhagwanpur", "Manglaur", "Laksar",
        "Doiwala", "Jaspur", "Kichha",
        "Sitarganj", "Tanakpur", "Khatima",
        "Vikasnagar", "Ramnagar", "Joshimath",
        "Srinagar", "Ranikhet", "Bhimtal",
        "Chakrata", "Devprayag", "Landhaura"
    ],

    "Haryana": [
        "Jagadhri", "Pehowa", "Shahabad",
        "Gohana", "Rewari", "Palwal",
        "Bahadurgarh", "Jind", "Kaithal",
        "Sirsa", "Fatehabad", "Narnaul"
    ],

    "Rajasthan": [
        "Churu", "Jhunjhunu", "Tonk",
        "Bhilwara", "Barmer", "Nagaur",
        "Dausa", "Hanumangarh", "Sri Ganganagar",
        "Sawai Madhopur", "Chittorgarh"
    ]
};

Object.entries(additionalTrainerCities)
    .forEach(([state, cities]) => {

        trainerCities[state] = [
            ...new Set([
                ...(trainerCities[state] || []),
                ...cities
            ])
        ].sort((a, b) => a.localeCompare(b));

    });
const trainerCitySelect =
    screen.querySelector("#gtrCity");

const trainerStateSelect =
    screen.querySelector("#gtrState");

let syncingTrainerLocation = false;

function loadTrainerCities(state = "", selectedCity = "") {

   const entries = Object.entries(trainerCities);

    const cities = entries.flatMap(
        ([stateName, cityNames]) =>
            cityNames.map(city => ({
                city,
                state: stateName
            }))
    );

    cities.sort((a, b) =>
        a.city.localeCompare(b.city)
    );

    trainerCitySelect.replaceChildren(
        new Option("Select city", "")
    );

    cities.forEach(item => {

        const option = new Option(
            item.city,
            item.city
        );

        option.dataset.state = item.state;

        // Show state alongside city in all-India list
       option.dataset.display =
    `${item.city}, ${item.state}`;

        trainerCitySelect.appendChild(option);

    });

    trainerCitySelect.value = selectedCity;

    trainerCitySelect.dispatchEvent(
        new Event("change", { bubbles: true })
    );
}

/* STATE SELECTED — FILTER CITIES */

trainerStateSelect.addEventListener("change", () => {

    if (syncingTrainerLocation) return;

    syncingTrainerLocation = true;

    const currentCity =
        trainerCitySelect.value;

    const validCities =
        trainerCities[trainerStateSelect.value] || [];

    loadTrainerCities(
        trainerStateSelect.value,
        validCities.includes(currentCity)
            ? currentCity
            : ""
    );

    syncingTrainerLocation = false;

});

/* CITY SELECTED — AUTOMATIC STATE */

trainerCitySelect.addEventListener("change", () => {

    if (syncingTrainerLocation) return;

    const option =
        trainerCitySelect.selectedOptions[0];

    if (!option?.dataset.state) return;

    syncingTrainerLocation = true;

    const selectedCity = option.value;
    const selectedState = option.dataset.state;

    trainerStateSelect.value = selectedState;

    trainerStateSelect.dispatchEvent(
        new Event("change", { bubbles: true })
    );

    loadTrainerCities(
        selectedState,
        selectedCity
    );

    syncingTrainerLocation = false;

});

/* INITIAL CITY OPTIONS */

loadTrainerCities();
    /* GYM OS — PREMIUM TRAINER DROPDOWNS */

if (window.matchMedia("(max-width: 767px)").matches) {

    ["gtrGender", "gtrCity", "gtrState"].forEach(id => {

        const select = screen.querySelector("#" + id);

        if (!select) return;

       const isState = id === "gtrState";
const isCity = id === "gtrCity";

const pickerTitle = {
    gtrGender: "Select Gender",
    gtrCity: "Select City",
    gtrState: "Select State"
}[id];

const searchable = isState || isCity;

        const trigger = document.createElement("button");

        trigger.type = "button";
        trigger.className = "gtr-select-trigger";
        trigger.setAttribute("aria-haspopup", "dialog");

        trigger.innerHTML = `
            <span></span>
            <svg viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round">
                <path d="m6 9 6 6 6-6"/>
            </svg>
        `;

        function updateTrigger() {

            trigger.querySelector("span").textContent =
                select.options[select.selectedIndex]?.text ||
                (pickerTitle);

        }

        select.classList.add("gtr-native-select");
        select.tabIndex = -1;

        select.insertAdjacentElement("afterend", trigger);

        updateTrigger();

        select.addEventListener("change", updateTrigger);

        select.addEventListener("invalid", event => {

            event.preventDefault();
            trigger.focus();
            trigger.click();

        });

        trigger.addEventListener("click", () => {

            const popup = document.createElement("dialog");

            popup.className = "gtr-picker-dialog";

            popup.innerHTML = `
                <div class="gtr-picker-header">

                    <strong>
    ${pickerTitle}
</strong>

                    <button type="button"
                        class="gtr-picker-close"
                        aria-label="Close">
                        ×
                    </button>

                </div>

               ${searchable ? `
                    <div class="gtr-picker-search">
                        <svg viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2">
                            <circle cx="10" cy="10" r="6"/>
                            <path d="m15 15 5 5"/>
                        </svg>

                        <input type="search"
                            placeholder="${isCity ? "Search city..." : "Search state..."}"
aria-label="${isCity ? "Search city" : "Search state"}">
                    </div>
                ` : ""}

                <div class="gtr-picker-options"></div>
            `;

            popup.setAttribute(
                "aria-label",
                pickerTitle
            );

            screen.appendChild(popup);

            const list = popup.querySelector(
                ".gtr-picker-options"
            );

            function renderOptions(query = "") {

                list.replaceChildren();

                Array.from(select.options)
                    .filter(option =>
                        option.value &&
                        !option.disabled &&
                        (option.dataset.display || option.text).toLowerCase()
                            .includes(query.toLowerCase())
                    )
                    .forEach(option => {

                        const item =
                            document.createElement("button");

                        item.type = "button";
                        item.className = "gtr-picker-option";

                        const label =
                            document.createElement("span");

                        label.textContent =
    option.dataset.display || option.text;

                        item.appendChild(label);

                        if (option.value === select.value) {

                            item.classList.add("selected");

                            item.innerHTML += `
                                <svg viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    stroke-width="2.5"
                                    stroke-linecap="round"
                                    stroke-linejoin="round">
                                    <path d="m5 12 4 4L19 6"/>
                                </svg>
                            `;

                        }

                        item.addEventListener("click", () => {

                            select.value = option.value;

                            select.dispatchEvent(
                                new Event("change", {
                                    bubbles: true
                                })
                            );

                            popup.close();

                        });

                        list.appendChild(item);

                    });

                if (!list.children.length) {

                    const empty = document.createElement("p");

                    empty.className = "gtr-picker-empty";
                    empty.textContent = "No results found";

                    list.appendChild(empty);

                }

            }

            renderOptions();

            popup.querySelector(".gtr-picker-close")
                .onclick = () => popup.close();

            popup.querySelector("input")
                ?.addEventListener("input", event => {

                    renderOptions(event.target.value.trim());

                });

            popup.addEventListener("click", event => {

                if (event.target === popup) {

                    const rect =
                        popup.getBoundingClientRect();

                    if (
                        event.clientX < rect.left ||
                        event.clientX > rect.right ||
                        event.clientY < rect.top ||
                        event.clientY > rect.bottom
                    ) {
                        popup.close();
                    }

                }

            });

            popup.addEventListener("close", () => {

                popup.remove();
                trigger.focus();

            }, { once: true });

            popup.showModal();

            popup.querySelector(".gtr-picker-close").focus();

            list.querySelector(".selected")
                ?.scrollIntoView({ block: "nearest" });

        });

    });

}

    screen.querySelector("#gtrName").value =
        user.displayName || "";

    const form = screen.querySelector("#gtrForm");
    const button = screen.querySelector("#gtrSave");
    const errorBox = screen.querySelector("#gtrError");

    form.addEventListener("submit", async event => {

        event.preventDefault();

        if (button.disabled) return;

        const data = new FormData(form);

        const profile = {
            name: String(data.get("name")).trim(),
            age: Number(data.get("age")),
            gender: String(data.get("gender")),
            city: String(data.get("city")).trim(),
            state: String(data.get("state"))
        };

        if (!profile.name || !profile.city) {
            errorBox.textContent =
                "Please complete all required fields.";
            return;
        }

        if (
    !trainerCities[profile.state]?.includes(profile.city)
) {
    errorBox.textContent =
        "Please select a valid city and state.";
    return;
}

        button.disabled = true;
        button.textContent = "Saving...";
        errorBox.textContent = "";

        try {

            await onSave(profile);

            screen.remove();

        } catch (error) {

            errorBox.textContent =
                error.message || "Unable to save profile.";

        } finally {

            button.disabled = false;
            button.textContent = "Save & Continue";

        }

    });

}