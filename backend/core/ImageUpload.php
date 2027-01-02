<?php
declare(strict_types=1);

// Saves one uploaded image safely.
//
//   $path = ImageUpload::save($_FILES['photo'], 'profiles');
//   // $path is like "storage/uploads/profiles/9f2c...e1.jpg": store it in the database.
//   // The page shows it at "/QuickBite-Food-Delivery/" + $path.
//
// Rules: JPG, PNG or WebP only, at most 2 MB. The real file content is checked,
// not the name the browser sent, and the file gets a new random name.
// storage/uploads/.htaccess stops any uploaded file from running as PHP.
final class ImageUpload
{
    private const MAX_BYTES = 2 * 1024 * 1024;

    // Real file type => extension we save it with
    private const ALLOWED_TYPES = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    public static function save(array $file, string $folder): string
    {
        // The folder name comes from our own code, never from the browser.
        if (preg_match('/^[a-z0-9-]+$/', $folder) !== 1) {
            throw new InvalidArgumentException('Invalid upload folder name.');
        }

        $error = $file['error'] ?? UPLOAD_ERR_NO_FILE;

        if ($error === UPLOAD_ERR_NO_FILE) {
            throw new HttpError(422, 'Please choose an image.');
        }

        if ($error === UPLOAD_ERR_INI_SIZE || $error === UPLOAD_ERR_FORM_SIZE) {
            throw new HttpError(422, 'The image must be 2 MB or smaller.');
        }

        if ($error !== UPLOAD_ERR_OK || !is_uploaded_file($file['tmp_name'] ?? '')) {
            throw new HttpError(400, 'The image could not be uploaded. Please try again.');
        }

        if ($file['size'] > self::MAX_BYTES) {
            throw new HttpError(422, 'The image must be 2 MB or smaller.');
        }

        // Read the type from the file's content, because the browser's type and name can be faked.
        $type = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);

        if (!isset(self::ALLOWED_TYPES[$type]) || getimagesize($file['tmp_name']) === false) {
            throw new HttpError(422, 'Only JPG, PNG or WebP images are allowed.');
        }

        $relativeFolder = 'storage/uploads/' . $folder;
        $absoluteFolder = dirname(__DIR__, 2) . '/' . $relativeFolder;

        if (!is_dir($absoluteFolder) && !mkdir($absoluteFolder, 0755, true) && !is_dir($absoluteFolder)) {
            throw new RuntimeException("Cannot create {$relativeFolder}");
        }

        // A random name, so nobody can guess it or overwrite someone else's file.
        $fileName = bin2hex(random_bytes(16)) . '.' . self::ALLOWED_TYPES[$type];

        if (!move_uploaded_file($file['tmp_name'], $absoluteFolder . '/' . $fileName)) {
            throw new RuntimeException("Cannot save the upload in {$relativeFolder}");
        }

        return $relativeFolder . '/' . $fileName;
    }

    private function __construct() {}
}
