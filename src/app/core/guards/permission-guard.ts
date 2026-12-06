import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth';
import { PermissionService } from '../services/permission.service';

export const permissionGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const permissionService = inject(PermissionService);
  const router = inject(Router);
  
  const user = auth.getUser();
  
  // Owner has all permissions
  if (user?.role === 'owner') {
    return true;
  }
  
  // Teacher needs specific permission
  const requiredPermission = route.data['permission'] as string;
  
  if (!requiredPermission) {
    return true; // No specific permission required
  }
  
  const hasPermission = permissionService.hasPermission(requiredPermission);
  
  if (hasPermission) {
    return true;
  }
  
  // No permission - redirect to overview
  router.navigate(['/dashboard/overview']);
  return false;
};
