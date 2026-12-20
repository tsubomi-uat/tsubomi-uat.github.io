/**
 * お問い合わせフォーム送信
 * FormSubmit（https://formsubmit.co/）経由で、js/config.js に設定したアドレスへ届きます。
 * 届いたメールに「返信」すると、入力されたお客様のアドレス宛に返信できます。
 */
// 受付停止中（config.js の enabled: false）は、準備中ページへ移動する
if (window.SITE_CONFIG && window.SITE_CONFIG.contact && window.SITE_CONFIG.contact.enabled === false) {
    location.replace('contact-preparing.html');
}

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const status = document.getElementById('contact-form-status');
    const submitBtn = form.querySelector('button[type="submit"]');
    const config = (window.SITE_CONFIG && window.SITE_CONFIG.contact) || {};

    const setStatus = (message, type) => {
        status.textContent = message;
        status.classList.toggle('is-error', type === 'error');
        status.classList.toggle('is-success', type === 'success');
    };

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (config.enabled === false) {
            setStatus('お問い合わせフォームは現在準備中です。', 'error');
            return;
        }

        if (!config.toEmail) {
            setStatus('送信先が設定されていません。', 'error');
            return;
        }

        // 入力チェック
        let firstInvalid = null;
        form.querySelectorAll('[required]').forEach((field) => {
            field.value = field.value.trim();
            const invalid = !field.checkValidity();
            field.setAttribute('aria-invalid', String(invalid));
            if (invalid && !firstInvalid) firstInvalid = field;
        });

        if (firstInvalid) {
            setStatus('未入力の項目、または正しくない形式の項目があります。', 'error');
            firstInvalid.focus();
            return;
        }

        submitBtn.disabled = true;
        setStatus('送信中です…', null);

        try {
            const data = Object.fromEntries(new FormData(form));
            Object.assign(data, {
                _subject: config.subject || 'Webサイトからのお問い合わせ',
                _replyto: data.email, // 返信先をお客様のアドレスにする
                _template: 'table',
                _captcha: 'false',
            });

            const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(config.toEmail)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify(data),
            });
            const result = await res.json();

            if (!res.ok || String(result.success) !== 'true') throw new Error(result.message || 'send failed');

            form.reset();
            form.querySelectorAll('[aria-invalid]').forEach((f) => f.removeAttribute('aria-invalid'));
            setStatus('お問い合わせを送信しました。担当者よりメールにてご連絡いたしますので、しばらくお待ちください。', 'success');
        } catch (err) {
            setStatus('送信に失敗しました。時間をおいて再度お試しください。', 'error');
        } finally {
            submitBtn.disabled = false;
        }
    });
});
