document.getElementById('submit-claim-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const insuranceId = document.getElementById('insuranceId').value;
    const claimId = document.getElementById('claimId').value;

    const response = await fetch('/api/submit-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ insuranceId, claimId }),
    });

    const data = await response.json();
    document.getElementById('response').textContent = JSON.stringify(data);
});

document.getElementById('track-claim-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const insuranceId = document.getElementById('insuranceIdTrack').value;
    const claimId = document.getElementById('claimIdTrack').value;

    const response = await fetch(`/api/track-claim/${insuranceId}/${claimId}`);
    const data = await response.json();
    document.getElementById('response').textContent = JSON.stringify(data);
});

document.getElementById('previous-claims-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const insuranceId = document.getElementById('insuranceIdPrev').value;

    const response = await fetch(`/api/previous-claims/${insuranceId}`);
    const data = await response.json();
    document.getElementById('response').textContent = JSON.stringify(data);
});
