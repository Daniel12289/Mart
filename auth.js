import { auth, db, ref, set, push, query, orderByChild, equalTo, get, child, update } from './firebase-config.js';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, signOut } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { friendlyError, showToast } from './utils.js';

export async function signUp(email, password, displayName, phone, location, referralCode = '') {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        const myRefCode = 'REF' + Math.random().toString(36).substring(2, 10).toUpperCase();
        const myAffCode = 'AFF' + Math.random().toString(36).substring(2, 10).toUpperCase();
        await updateProfile(user, { displayName });
        const userDataObj = { email, displayName, phone, location, referralCode: myRefCode, affiliateCode: myAffCode, wallet: 0, totalEarnings: 0, createdAt: Date.now(), isSeller: true };
        await set(ref(db, 'users/' + user.uid), userDataObj);
        if (referralCode && referralCode.trim() !== '') await processReferral(user.uid, referralCode.trim().toUpperCase());
        return { success: true, user };
    } catch (error) {
        return { success: false, error: friendlyError(error.code, error.message) };
    }
}

export async function processReferral(newUserId, referralCode) {
    try {
        if (!referralCode || referralCode.trim() === '') return;
        referralCode = referralCode.trim().toUpperCase();
        const newUserSnap = await get(ref(db, 'users/' + newUserId));
        if (newUserSnap.exists() && newUserSnap.val().referralCode === referralCode) { console.log('Self-referral prevented'); return; }
        const usersQuery = query(ref(db, 'users'), orderByChild('referralCode'), equalTo(referralCode));
        const snapshot = await get(usersQuery);
        if (snapshot.exists()) {
            const users = snapshot.val();
            const referrerId = Object.keys(users)[0];
            if (referrerId === newUserId) { console.log('Self-referral prevented'); return; }
            const existingRefSnap = await get(ref(db, `referrals/${referrerId}/${newUserId}`));
            if (existingRefSnap.exists()) { console.log('Duplicate referral prevented'); return; }
            const newUserEmail = newUserSnap.exists() ? (newUserSnap.val().email || '') : '';
            await set(ref(db, `referrals/${referrerId}/${newUserId}`), { referredUserId: newUserId, referredUserEmail: newUserEmail, bonusAmount: 200, timestamp: Date.now() });
            const referrerSnap = await get(ref(db, 'users/' + referrerId));
            if (referrerSnap.exists()) {
                const referrerData = referrerSnap.val();
                const newWallet = (referrerData.wallet || 0) + 200;
                const newEarnings = (referrerData.totalEarnings || 0) + 200;
                await update(ref(db, 'users/' + referrerId), { wallet: newWallet, totalEarnings: newEarnings });
                const earningRef = push(ref(db, 'affiliate_earnings'));
                await set(earningRef, { userId: referrerId, amount: 200, type: 'referral', fromUserId: newUserId, timestamp: Date.now() });
                console.log('Referral bonus credited: ₦200 to', referrerId);
            }
        } else {
            console.log('Referral code not found:', referralCode);
        }
    } catch (error) { console.error('Referral processing error:', error); }
}

export async function signIn(email, password) {
    try { const userCredential = await signInWithEmailAndPassword(auth, email, password); return { success: true, user: userCredential.user }; }
    catch (error) { return { success: false, error: friendlyError(error.code, error.message) }; }
}

export async function logOut() { await signOut(auth); return { success: true }; }

export async function getUserData(userId) {
    try {
        const snapshot = await get(child(ref(db), `users/${userId}`));
        if (snapshot.exists()) return { success: true, data: snapshot.val() };
        return { success: false, error: 'User not found' };
    } catch (error) { return { success: false, error: friendlyError(error.code, error.message) }; }
}

export async function updateUserProfile(updates) {
    const user = auth.currentUser;
    if (!user) return { success: false, error: 'Please sign in first.' };
    try {
        await update(ref(db, `users/${user.uid}`), updates);
        if (updates.displayName) await updateProfile(user, { displayName: updates.displayName });
        return { success: true };
    } catch (error) { return { success: false, error: friendlyError(error.code, error.message) }; }
}
