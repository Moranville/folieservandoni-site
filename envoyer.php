<?php
// Reçoit le formulaire de la page Réservation et l'envoie par courriel à la maison.
// Rien n'est écrit sur le serveur, aucun cookie. Le navigateur est ensuite renvoyé vers la page,
// à l'ancre qui affiche la confirmation ou l'échec (voir Reservation.dc.html, classe fs-avis).
// Contrôle des champs, sans rien envoyer : « php envoyer.php » en ligne de commande.
declare(strict_types=1);
ini_set('display_errors', '0'); // jamais d'erreur PHP montrée au public

const DESTINATAIRE = 'info@folieservandoni.com';
const EXPEDITEUR = 'La Folie Servandoni <site@folieservandoni.com>';
const OBJET = 'Réservation : message du site';
const LANGUES = ['Français', 'Nederlands', 'English']; // les choix du formulaire, mot pour mot
// Champ => [longueur maximale en caractères (le maxlength de la page), obligatoire].
const CHAMPS = [
    'nom' => [100, true],
    'courriel' => [254, true],
    'organisation' => [150, false],
    'nombre' => [4, false],
    'langue' => [20, true],
    'message' => [5000, false],
];

// Les champs reçus -> les champs vérifiés, ou null dès qu'un seul est refusé.
function lire(array $recu): ?array
{
    $m = [];
    foreach (CHAMPS as $nom => [$max, $obligatoire]) {
        $valeur = $recu[$nom] ?? '';
        if (!is_string($valeur)) {
            return null;
        }
        $valeur = trim(str_replace(["\r\n", "\r"], "\n", $valeur));
        // Aucun caractère de commande, donc aucun retour à la ligne : rien ne peut ajouter un en-tête
        // au courriel. Seul le message garde tabulations et retours à la ligne : il va dans le corps.
        // Le « u » refuse aussi ce qui n'est pas de l'UTF-8.
        $refuses = $nom === 'message' ? '\x00-\x08\x0B-\x1F\x7F' : '\x00-\x1F\x7F';
        $motif = '/^[^' . $refuses . ']{' . ($obligatoire ? 1 : 0) . ',' . $max . '}$/Du';
        if (preg_match($motif, $valeur) !== 1) {
            return null;
        }
        $m[$nom] = $valeur;
    }
    if (filter_var($m['courriel'], FILTER_VALIDATE_EMAIL) === false) {
        return null;
    }
    if ($m['nombre'] !== '') { // de 1 à 9999
        if (preg_match('/^[0-9]+$/D', $m['nombre']) !== 1 || (int) $m['nombre'] < 1) {
            return null;
        }
        $m['nombre'] = (string) (int) $m['nombre'];
    }
    if (!in_array($m['langue'], LANGUES, true)) {
        return null;
    }
    $m['prevenir'] = isset($recu['prevenir']) ? 'oui' : 'non';
    return $m;
}

// La page Réservation de chaque langue : le formulaire traduit envoie la sienne (champ caché « retour »).
const RETOURS = ['', 'nl/', 'en/', 'zh/', 'ja/', 'ko/'];

// Renvoie le navigateur vers la page Réservation (303 : recharger la page ne renvoie pas le formulaire).
function vers(string $ancre): void
{
    $retour = $_POST['retour'] ?? '';
    $retour = is_string($retour) && in_array($retour, RETOURS, true) ? $retour : '';
    header('Location: /' . $retour . 'reservation/' . $ancre, true, 303);
    exit;
}

if (PHP_SAPI === 'cli') {
    $bon = ['nom' => 'Ada Lovelace', 'courriel' => 'ada@example.com', 'nombre' => '12', 'langue' => 'English', 'message' => "Bonjour,\r\ndeux lignes."];
    $cas = [
        'envoi normal' => [$bon, true],
        'nombre et message vides' => [['nombre' => '', 'message' => ''] + $bon, true],
        'nom vide' => [['nom' => ' '] + $bon, false],
        'courriel invalide' => [['courriel' => 'ada@'] + $bon, false],
        'en-tête glissé dans le courriel' => [['courriel' => "ada@example.com\r\nBcc: autre@example.com"] + $bon, false],
        'retour à la ligne dans le nom' => [['nom' => "Ada\nBcc: autre@example.com"] + $bon, false],
        'nombre trop grand' => [['nombre' => '10000'] + $bon, false],
        'nombre nul' => [['nombre' => '0'] + $bon, false],
        'langue hors liste' => [['langue' => 'Klingon'] + $bon, false],
        'champ en tableau' => [['nom' => ['Ada']] + $bon, false],
        'message trop long' => [['message' => str_repeat('a', 5001)] + $bon, false],
    ];
    foreach ($cas as $quoi => [$recu, $attendu]) {
        if ((lire($recu) !== null) !== $attendu) {
            fwrite(STDERR, "envoyer.php : contrôle manqué, « $quoi »\n");
            exit(1);
        }
    }
    echo "envoyer.php : contrôle réussi\n";
    exit(0);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    vers(''); // seul l'envoi du formulaire (POST) est accepté
}

// La demande vient-elle du site ? Le navigateur le dit dans Origin, sinon dans Referer.
$source = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($source === '' || $source === 'null') {
    $source = $_SERVER['HTTP_REFERER'] ?? '';
}
$hote = (string) preg_replace('/:\d+$/', '', $_SERVER['HTTP_HOST'] ?? '');
if ($source !== '' && strcasecmp((string) parse_url($source, PHP_URL_HOST), $hote) !== 0) {
    vers('#message-non-envoye');
}

// Champ piège : invisible dans la page, seul un robot le remplit. On répond comme si tout allait bien.
if (($_POST['sujet'] ?? '') !== '') {
    vers('#message-envoye');
}

$m = lire($_POST);
if ($m === null) {
    vers('#message-non-envoye');
}

$corps = "Nom : {$m['nom']}\n"
    . "Courriel : {$m['courriel']}\n"
    . "Organisation : {$m['organisation']}\n"
    . "Nombre de personnes : {$m['nombre']}\n"
    . "Langue : {$m['langue']}\n"
    . "Me tenir informé : {$m['prevenir']}\n\n"
    . "Message :\n{$m['message']}\n";

// ponytail: aucune limite d'envois, puisque rien n'est gardé sur le serveur. Si des robots passent
// le champ piège, ajouter une limite par adresse IP ou un contrôle du type Turnstile.
try {
    $envoye = mail(
        DESTINATAIRE,
        '=?UTF-8?B?' . base64_encode(OBJET) . '?=',
        chunk_split(base64_encode($corps)),
        [
            'From' => EXPEDITEUR,
            'Reply-To' => $m['courriel'],
            'MIME-Version' => '1.0',
            'Content-Type' => 'text/plain; charset=UTF-8',
            'Content-Transfer-Encoding' => 'base64',
        ]
    );
} catch (Throwable $erreur) {
    $envoye = false;
}
vers($envoye ? '#message-envoye' : '#message-non-envoye');
