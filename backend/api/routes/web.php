<?php

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Auth;
use Illuminate\Http\Request;

// Existing Laravel welcome page
Route::get('/', function () {
    return view('welcome');
});

/*
|--------------------------------------------------------------------------
| Developer 02 - Local Shop Owner Demo Authentication
|--------------------------------------------------------------------------
| This login is available only in the local environment
| with the approved local SQLite demo database.
| It must not be used for production authentication.
*/

$isLocalDemo = app()->environment('local')
    && config('database.default') === 'sqlite'
    && is_file(database_path('database.sqlite'))
    && realpath((string) config('database.connections.sqlite.database'))
        === realpath(database_path('database.sqlite'));

if ($isLocalDemo) {

    // Display the local demo login page
    Route::get('/dev02-demo/login', function () {
        return view('dev02-demo-login');
    });

    // Authenticate the local demo Shop Owner
    Route::post('/dev02-demo/login', function (Request $request) {

        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        // Only the local demo account can use this login
        if (
            $credentials['email'] !== 'dev02.owner@example.test'
            || !Auth::guard('web')->attempt($credentials)
        ) {
            return back()->withErrors([
                'email' => 'Invalid demo login credentials.',
            ]);
        }

        // Protect against session fixation
        $request->session()->regenerate();

        return redirect('/dev02-demo/login')
            ->with(
                'status',
                'Login successful! You can now open the Shop Owner Dashboard.'
            );

    })->middleware('throttle:5,1');

    // Logout the local demo Shop Owner
    Route::post('/dev02-demo/logout', function (Request $request) {

        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/dev02-demo/login');

    })->middleware('auth:web');
}