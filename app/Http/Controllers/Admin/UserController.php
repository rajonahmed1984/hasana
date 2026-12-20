<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rules\Password;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $users = User::orderBy('created_at', 'desc')->get();
        if ($request->expectsJson()) {
            return response()->json([
                'users' => $users,
                'currentUser' => auth()->user(),
            ]);
        }
        return view('admin.spa');
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => ['required', 'confirmed', Password::min(10)->mixedCase()->numbers()->symbols()],
        ]);

        $validated['password'] = Hash::make($validated['password']);

        $created = User::create($validated);

        Log::channel('security')->info('admin.user.created', [
            'event' => 'admin.user.created',
            'actor_id' => $request->user()?->id,
            'target_user_id' => $created->id,
            'ip' => $request->ip(),
            'request_id' => $request->attributes->get('request_id'),
        ]);

        return response()->json(['message' => 'User created successfully!']);
    }

    public function update(Request $request, User $user)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email,' . $user->id,
            'password' => ['nullable', 'confirmed', Password::min(10)->mixedCase()->numbers()->symbols()],
        ]);

        $passwordChanged = !empty($validated['password']);
        if ($passwordChanged) {
            $validated['password'] = Hash::make($validated['password']);
        } else {
            unset($validated['password']);
        }

        $user->update($validated);

        Log::channel('security')->info('admin.user.updated', [
            'event' => 'admin.user.updated',
            'actor_id' => $request->user()?->id,
            'target_user_id' => $user->id,
            'password_changed' => $passwordChanged,
            'ip' => $request->ip(),
            'request_id' => $request->attributes->get('request_id'),
        ]);

        return response()->json(['message' => 'User updated successfully!']);
    }

    public function destroy(Request $request, User $user)
    {
        // Prevent deleting yourself
        if ($user->id === auth()->id()) {
            return response()->json(['message' => 'You cannot delete yourself!'], 403);
        }

        $deletedId = $user->id;
        $user->delete();

        Log::channel('security')->info('admin.user.deleted', [
            'event' => 'admin.user.deleted',
            'actor_id' => $request->user()?->id,
            'target_user_id' => $deletedId,
            'ip' => $request->ip(),
            'request_id' => $request->attributes->get('request_id'),
        ]);

        return response()->json(['message' => 'User deleted successfully!']);
    }
}
