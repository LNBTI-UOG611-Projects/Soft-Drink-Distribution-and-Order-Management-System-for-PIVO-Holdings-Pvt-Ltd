<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>PIVO - Shop Owner Login</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            background: #f5f5f5;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            margin: 0;
        }

        .card {
            background: white;
            padding: 30px;
            width: 350px;
            border-radius: 12px;
            box-shadow: 0 5px 20px #0002;
        }

        h2 { color: #c3004a; }

        input, button {
            box-sizing: border-box;
            width: 100%;
            padding: 12px;
            margin-top: 10px;
            border-radius: 6px;
        }

        input { border: 1px solid #ccc; }

        button {
            background: #c3004a;
            color: white;
            border: none;
            cursor: pointer;
        }

        .success { color: green; }
        .error { color: red; }
    </style>
</head>
<body>
    <div class="card">
        <h2>PIVO Shop Owner</h2>
        <p>Local Demo Login</p>

        @if(session('status'))
            <p class="success">{{ session('status') }}</p>
        @endif

        @error('email')
            <p class="error">{{ $message }}</p>
        @enderror

        @if(!Auth::guard('web')->check())
            <form method="POST" action="/dev02-demo/login">
                @csrf

                <input
                    type="email"
                    name="email"
                    value="dev02.owner@example.test"
                    readonly
                    required
                >

                <input
                    type="password"
                    name="password"
                    placeholder="Enter demo password"
                    required
                >

                <button type="submit">Login</button>
            </form>
        @else
            <p class="success">Login successful!</p>

            <a href="http://127.0.0.1:5173/dashboard/shop-owner">
                Open Shop Owner Dashboard
            </a>

            <form method="POST" action="/dev02-demo/logout">
                @csrf
                <button type="submit">Logout</button>
            </form>
        @endif
    </div>
</body>
</html>
