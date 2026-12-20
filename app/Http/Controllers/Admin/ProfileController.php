<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rules\Password;

class ProfileController extends Controller
{
    public function show(Request $request)
    {
        $user = Auth::user();
        if ($request->expectsJson()) {
            return response()->json(['user' => $user]);
        }
        return view('admin.spa');
    }

    public function edit(Request $request)
    {
        $user = Auth::user();
        if ($request->expectsJson()) {
            return response()->json(['user' => $user]);
        }
        return view('admin.spa');
    }

    public function update(Request $request)
    {
        $user = Auth::user();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,' . $user->id,
        ]);

        $user->update($validated);

        Log::channel('security')->info('admin.profile.updated', [
            'event' => 'admin.profile.updated',
            'user_id' => $user->id,
            'ip' => $request->ip(),
            'request_id' => $request->attributes->get('request_id'),
        ]);

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Profile updated successfully!',
                'user' => $user->refresh(),
            ]);
        }

        return redirect()->route('admin.profile.show')
            ->with('success', 'Profile updated successfully!');
    }

    public function editPassword(Request $request)
    {
        return view('admin.spa');
    }

    public function updatePassword(Request $request)
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::min(10)->mixedCase()->numbers()->symbols()],
        ]);

        $user = Auth::user();
        $user->update([
            'password' => Hash::make($validated['password']),
        ]);
        $request->session()->regenerate();

        Log::channel('security')->info('admin.profile.password_changed', [
            'event' => 'admin.profile.password_changed',
            'user_id' => $user->id,
            'ip' => $request->ip(),
            'request_id' => $request->attributes->get('request_id'),
        ]);

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'Password changed successfully!',
            ]);
        }

        return redirect()->route('admin.profile.show')
            ->with('success', 'Password changed successfully!');
    }
}
