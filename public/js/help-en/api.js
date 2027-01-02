// Guide de Listo en anglais : chapitre « API et clés d'API » (voir public/js/help-content.js).
export default {
  id: 'api',
  title: 'API and API keys',
  sections: [
    {
      id: 'api-quoi',
      title: 'What it\'s for',
      blocks: [
        'The API lets a script or a tool (a dashboard, an automation, a program of your own) read and write in Listo without going through the app. It reaches the same things as an AI assistant ([[claude-quoi]]): lists and items, notes, projects and cards, Agenda appointments, and a few statistics (numbers only).',
        'A tool identifies itself with an API key that you create in Listo. It then acts with your account and your rights, never more: what it adds shows up under your name.',
        'This access only exists if the Admin has turned it on and allowed it for you ([[api-admin]]). Otherwise, the “API keys” section doesn\'t appear in “My account”.',
      ],
    },
    {
      id: 'api-cles',
      title: 'Create and revoke a key',
      blocks: [
        { ol: [
          'Settings, “My account”, “API keys” section, “My keys”.',
          'Tap “New key” and give it a name that says what it\'s for (for example ‘Dashboard’).',
          '“Access”: “Read only” (the tool only reads) or “Read and write”.',
          '“Scope”: “Whole account”, or “Choose” to give only some lists and some projects. A limited key reaches neither notes nor the Agenda, and creates no lists or projects.',
          '“Expiry”: “Never”, or a duration; an expired key stops working.',
          'Tap “Create key”: the key is shown only once. Tap “Copy key” and paste it into your tool, then “Done”. Listo doesn\'t keep it: if it\'s lost, create another one.',
        ] },
        'Each key shows its access, its scope, when it was last used and its expiry. The trash can at the end of the row revokes it, after confirmation (“Revoke”): tools that use it lose access right away. You can have up to 20 keys.',
        { note: 'A key opens your account: keep it like a password. Never put it in an address, in a message or in a shared file. If in doubt, revoke it and create another one.' },
      ],
    },
    {
      id: 'api-appeler',
      title: 'Call the API',
      blocks: [
        'The API address is shown at the top of the “API keys” page (with a button to copy it): it\'s Listo\'s address followed by `/v1`. The key goes in the `Authorization` header, after `Bearer`; never in the address.',
        { sub: 'Operations' },
        'Each operation is called with `POST /v1/` followed by its name (for example `POST /v1/list_lists`), with a JSON body holding its arguments (`{}` if there are none). The answer is a JSON object. `GET /v1` gives the full list of operations, with their description, their arguments and whether they write (`write`).',
        { code: 'curl -H "Authorization: Bearer lk_…" https://listo.exemple.fr/v1' },
        { code: 'curl -X POST -H "Authorization: Bearer lk_…" -H "Content-Type: application/json" -d \'{}\' https://listo.exemple.fr/v1/list_lists' },
        { code: 'curl -X POST -H "Authorization: Bearer lk_…" -H "Content-Type: application/json" -d \'{"list_id":"…","items":[{"name":"Milk"}]}\' https://listo.exemple.fr/v1/add_items' },
        { table: {
          head: ['Area', 'Read', 'Write (“Read and write” key)'],
          rows: [
            ['Lists', '`list_lists`, `read_list`, `read_item_photo`', '`add_items`, `set_checked`, `update_items`, `delete_items`, `remove_checked`, `uncheck_all`, `create_list`, `update_list`, `duplicate_list`, `archive_list`, `trash_list`, `hide_frequent_item`, `set_aisle_numbers`, `check_price`, `answer_found_price`, `reserve_item`, `cancel_reservation`, `add_item_photo`, `remove_item_photo`'],
            ['Notes', '`list_notes`, `read_note`, `read_note_photo`', '`create_note`, `append_to_note`, `replace_note_text`, `check_note_task`, `set_note_labels`, `create_label`, `delete_note`, `add_note_photo`, `remove_note_photo`'],
            ['Projects', '`list_projects`, `read_project`, `read_card`, `read_card_photo`', '`create_project`, `update_project`, `duplicate_project`, `trash_project`, columns, labels, `create_cards`, `update_cards`, `move_cards`, `duplicate_card`, `check_card_task`, `add_comments`, `update_comment`, `delete_comment`, `delete_cards`, `set_relations`, `add_card_photo`, `remove_card_photo`'],
            ['Agenda', '`list_events`, `read_event`', '`create_event`, `update_event`, `delete_event`, `import_calendar`'],
            ['Expenses', '`list_expense_groups`, `read_expense_group`', '`add_expense`, `update_expense`, `delete_expense`, `add_repayment`, `update_repayment`, `delete_repayment`, `create_expense_group`, `update_expense_group`, `trash_expense_group`, `manage_expense_person`'],
            ['Reminders', '', '`set_my_reminders`'],
            ['Shared', '`list_trash`', '`restore_from_trash`, `leave_shared`, `set_my_settings`'],
            ['Account', '`read_inbox`, `read_my_account`', '`mark_inbox_read`, `delete_inbox`, `update_my_account`'],
          ],
        } },
        'The rules are the AI assistants\' ([[claude-jamais]]): never delete for good, empty the trash, share, manage a public link or touch account security. Moving to the trash and restoring are possible; a reservation is never read, only made or removed (`reserve_item`, `cancel_reservation`). A photo is sent as a JPEG, in base64, in the body (2 MB at most), and read the same way (`image` field).',
      ],
    },
    {
      id: 'api-stats',
      title: 'Statistics',
      blocks: [
        '`GET /v1/stats` gives numbers only, for what the key reaches:',
        { ul: [
          '`lists`: items left to do in total (`items_remaining`) and for each list (archived lists left out);',
          '`tasks`: dated tasks and cards that are overdue (`late`), due today (`today`) and upcoming (`upcoming`), like the Home screen\'s “Agenda” tile;',
          '`appointments`: today\'s appointments (`today`) and the next 7 days\', today included (`next_7_days`);',
          '`projects`: the number of cards in each column of each project;',
          '`notes`: the number of notes (`count`), trash left out.',
        ] },
        'A part the key doesn\'t reach is `null`: a feature you don\'t use, or a key limited to some lists and projects (notes and Agenda).',
      ],
    },
    {
      id: 'api-erreurs',
      title: 'Answers and errors',
      blocks: [
        'An error answers `{"error": "…"}`, with a text in French.',
        { table: {
          head: ['Code', 'Meaning'],
          rows: [
            ['200', 'Done.'],
            ['400', 'Invalid arguments, or unreadable JSON.'],
            ['401', 'Key missing, unknown, expired or revoked.'],
            ['403', 'Write operation with a “Read only” key.'],
            ['404', 'Unknown operation; or the API is disabled.'],
            ['413', 'Body too large (20 KB, or 7 MB to add a photo).'],
            ['422', 'Operation refused: list not found, archived list, not enough rights… The text says why; nothing was written.'],
            ['429', 'Too many calls: 600 per hour per key. The `Retry-After` header says how many seconds to wait.'],
          ],
        } },
      ],
    },
    {
      id: 'api-admin',
      title: 'Turn on the API',
      server: true,
      blocks: [
        'The API is disabled at first. The Admin turns it on in Settings, “Administration”, “Server” group, “API keys” row: the switch applies right away, for every account. Disabled, the `/v1` address answers “not found” (404) and the section disappears from “My account”; keys already created work again if it\'s turned back on.',
        'Each account also has its “API keys” box ([[roles-comptes]]): checked at first for a user, unchecked for a guest. Unchecked, their keys stop working (without being deleted).',
        'The same page shows every account\'s keys: name, access, scope (a number of lists or projects, never their names), last use, expiry; the trash can revokes a key. The Admin never sees the key itself: Listo only keeps its fingerprint.',
        'Proxy: the `/v1` address goes through the same host as Listo and must not ask for a login (a script can\'t log in); the key is enough.',
        'Security log (never the key or any content): `api_key_created`, `api_key_revoked`, `admin_api_keys_changed`, `admin_api_key_revoked`, `api_key_refused` (key refused, at most one line per minute per address), `api_key_limited` (limit reached), `api_call` (one line per call, with the number of results).',
      ],
    },
  ],
};
