import { auth, db } from "./firebase-config.js";

import {

    createUserWithEmailAndPassword,

    sendEmailVerification

} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {

    doc,

    setDoc,

    serverTimestamp

} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const form = document.getElementById("register-form");
const message = document.getElementById("message");

form.addEventListener("submit", async (e) => {

    e.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirm-password").value;

    message.textContent = "";

    if (password !== confirmPassword) {
        message.textContent = "Passwords do not match.";
        return;
    }

    try {

        const userCredential = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        const user = userCredential.user;

        await sendEmailVerification(user);

        await setDoc(doc(db, "users", user.uid), {

            name,
            email,
            phone,

            role: "visitor",

            active: true,

            permissions: {
                dashboard: false,
                news: false,
                events: false,
                sermons: false,
                gallery: false,
                parishes: false,
                clergy: false,
                leadership: false,
                archdeaconries: false,
                ministries: false,
                institutions: false,
                knowledge: false,
                documents: false,
                downloads: false,
                users: false,
                admins: false,
                settings: false
            },

            createdAt: serverTimestamp(),
            lastLogin: serverTimestamp()

        });

        message.style.color = "green";

        message.textContent =
            "Registration successful. Please verify your email before logging in.";

        form.reset();

    } catch (error) {

        console.error(error);

        message.style.color = "red";

        message.textContent = error.message;

    }

});