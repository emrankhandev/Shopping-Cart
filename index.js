import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-app.js"
import {
    getDatabase,
    ref,
    push,
    onValue,
    remove } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-database.js"

import {
    getAuth,
    onAuthStateChanged,
    GoogleAuthProvider,
    signInWithPopup,
    signOut } from "https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js"


const firebaseConfig = {
    databaseURL: "https://shopping-cart-56a7d-default-rtdb.asia-southeast1.firebasedatabase.app/",
    apiKey: "AIzaSyCxhFA2fB9cjOS6MJMIRAJqoa4ycyzTaXA",
    authDomain: "shopping-cart-56a7d.firebaseapp.com",
}

const DEMO_MODE_KEY = "shopping-cart-demo-mode"
const DEMO_LIST_KEY = "shopping-cart-demo-list"


const app = initializeApp(firebaseConfig)
const database = getDatabase(app)
const auth = getAuth(app)
const provider = new GoogleAuthProvider()


const inputEl = document.getElementById("input-el")
const addBtnEl = document.getElementById("add-btn-el")
const shoppingListEl = document.getElementById("shoppingList-el")
const loggedOutView = document.getElementById("logged-out-view")
const loggedInView = document.getElementById("logged-in-view")
const loadingView = document.getElementById("loading-view")
const continueWithGoogle = document.getElementById('continue-with-google')
const continueWithDemo = document.getElementById('continue-with-demo')
const userName = document.getElementById('user-name')
const logOut = document.getElementById("log-out")

continueWithDemo.hidden = !(import.meta.env?.DEV || new URLSearchParams(location.search).has("demo"))

onAuthStateChanged(auth, function (user) {
    if (isDemoActive()) return
    if (user) {
        showLoggedInView()
        fetchFromDB()
        showUserName(userName, user)
    } else {
        showLoggedOutView()
    }
})

continueWithGoogle.addEventListener('click', function() {
    continueWithGoogle.disabled = true
    showLoadingView()
    signInWithPopup(auth, provider)
        .then((result) => {
        })
        .catch((error) => {
            console.error(error.message)
            showLoggedOutView()
        }) 
})

continueWithDemo.addEventListener('click', function () {
    localStorage.setItem(DEMO_MODE_KEY, "true")
    enterDemoMode()
})

addBtnEl.addEventListener("click", function () {
    if (inputEl.value) {
        if (isDemoActive()) {
            addDemoItem(inputEl.value)
        } else {
            const userShoppingListInDB = ref(database, `users/${auth.currentUser.uid}/shoppingList`)
            push(userShoppingListInDB, inputEl.value)
        }
        clearInputField()
    }
})

logOut.addEventListener('click', function() {
    if (isDemoActive()) {
        localStorage.removeItem(DEMO_MODE_KEY)
        showLoggedOutView()
        return
    }
    signOut(auth)
})

function fetchFromDB() {
    clearItemsFromShoppingList()
    const userShoppingListInDB = ref(database, `users/${auth.currentUser.uid}/shoppingList`)
    onValue(userShoppingListInDB, function (snapshot) {
    if (snapshot.exists()) {
        let itemsArray = Object.entries(snapshot.val())
        clearItemsFromShoppingList()
        for (let i = 0; i < itemsArray.length; i++) {
            let currentItem = itemsArray[i]
            let currentItemId = currentItem[0]
            let currentItemValue = currentItem[1]
            appendItemsToShoppingListEL(currentItemId, currentItemValue, removeItemFromDB)
        }
    } else {
        showEmptyListMessage()
    }
    })
}

function appendItemsToShoppingListEL(itemId, itemValue, onRemove) {
    let newEl = document.createElement('li')
    newEl.textContent = itemValue
    newEl.addEventListener('click', function () {
        onRemove(itemId)
    })
    shoppingListEl.append(newEl)
}

function removeItemFromDB(itemId) {
    let exactItemLocationInDB = ref(database, `users/${auth.currentUser.uid}/shoppingList/${itemId}`)
    remove(exactItemLocationInDB)
}

function showUserName(userElement, user) {
    const displayName = user.displayName
    if(displayName) {
        const userFirstName = displayName.split(" ")[0]
        userElement.textContent = `Hi, ${userFirstName}`
    } else {
        userElement.textContent = `New User`
    }
}

function clearInputField() {
    inputEl.value = ""
}

function clearItemsFromShoppingList() {
    shoppingListEl.innerHTML = ""
}

function showLoadingView() {
    loadingView.style.display = "flex"
    loggedInView.style.display = "none"
    loggedOutView.style.display = "none"
}

function showLoggedInView() {
    loadingView.style.display = "none"
    loggedInView.style.display = "block"
    loggedOutView.style.display = "none"
}

function showLoggedOutView() {
    loadingView.style.display = "none"
    loggedInView.style.display = "none"
    loggedOutView.style.display = "block"
    continueWithGoogle.disabled = false
}

function showEmptyListMessage() {
    shoppingListEl.innerHTML = "<h2 class='shopping-message'>No items here yet! Please input an item and hit the 'Add to cart' button.</h2>"
}

function isDemoActive() {
    return localStorage.getItem(DEMO_MODE_KEY) === "true"
}

function getDemoItems() {
    return JSON.parse(localStorage.getItem(DEMO_LIST_KEY) || "[]")
}

function saveDemoItems(items) {
    localStorage.setItem(DEMO_LIST_KEY, JSON.stringify(items))
}

function enterDemoMode() {
    showLoggedInView()
    userName.textContent = "Hi, Demo"
    renderDemoItems()
}

function renderDemoItems() {
    clearItemsFromShoppingList()
    const items = getDemoItems()
    if (items.length === 0) {
        showEmptyListMessage()
        return
    }
    for (const item of items) {
        appendItemsToShoppingListEL(item.id, item.value, removeDemoItem)
    }
}

function addDemoItem(value) {
    saveDemoItems([...getDemoItems(), { id: crypto.randomUUID(), value }])
    renderDemoItems()
}

function removeDemoItem(itemId) {
    saveDemoItems(getDemoItems().filter(item => item.id !== itemId))
    renderDemoItems()
}

if (isDemoActive()) {
    enterDemoMode()
}

if (import.meta.env.PROD && "serviceWorker" in navigator) {
    window.addEventListener("load", function () {
        navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" })
    })
}







