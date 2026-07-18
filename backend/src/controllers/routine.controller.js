import prisma from '../config/db.js';

export const createRoutine = async (req, res) => {
  const { name, description, isTemplate, clientId, workouts, meals, routineWorkouts, routineMeals } = req.body;
  const finalWorkouts = workouts || routineWorkouts;
  const finalMeals = meals || routineMeals;
  try {
    const routine = await prisma.$transaction(async (tx) => {
      const created = await tx.routine.create({
        data: {
          name,
          description,
          isTemplate,
          assignedUserId: clientId || null,
          creatorId: req.user.id
        }
      });

      if (finalWorkouts && finalWorkouts.length > 0) {
        await tx.routineWorkout.createMany({
          data: finalWorkouts.map(w => ({
            routineId: created.id,
            workoutId: w.workoutId,
            dayOfWeek: parseInt(w.dayOfWeek),
            sets: parseInt(w.sets) || 4,
            reps: String(w.reps) || "12"
          }))
        });
      }

      if (finalMeals && finalMeals.length > 0) {
        await tx.routineMeal.createMany({
          data: finalMeals.map(m => ({
            routineId: created.id,
            foodId: m.foodId,
            mealTime: m.mealTime,
            dayOfWeek: m.dayOfWeek ? parseInt(m.dayOfWeek) : 1
          }))
        });
      }

      return await tx.routine.findUnique({
        where: { id: created.id },
        include: {
          routineWorkouts: { include: { workout: true } },
          routineMeals: { include: { food: true } }
        }
      });
    });

    return res.status(201).json({ status: 'success', data: routine });
  } catch (error) {
    console.error('Error creating routine:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al crear la rutina.' });
  }
};

export const getRoutines = async (req, res) => {
  try {
    let routines;
    if (req.user.role === 'ADMIN') {
      routines = await prisma.routine.findMany({
        include: {
          assignedUser: { select: { email: true, profile: { select: { fullName: true } } } },
          routineWorkouts: { include: { workout: true } },
          routineMeals: { include: { food: true } }
        },
        orderBy: { name: 'asc' }
      });
    } else {
      // Clients only see their own assigned routines
      routines = await prisma.routine.findMany({
        where: { assignedUserId: req.user.id },
        include: {
          routineWorkouts: { include: { workout: true } },
          routineMeals: { include: { food: true } }
        },
        orderBy: { updatedAt: 'desc' }
      });
    }
    return res.status(200).json({ status: 'success', data: routines });
  } catch (error) {
    console.error('Error fetching routines:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al obtener las rutinas.' });
  }
};

export const getRoutineById = async (req, res) => {
  const { id } = req.params;
  try {
    const routine = await prisma.routine.findUnique({
      where: { id },
      include: {
        routineWorkouts: {
          include: { workout: true },
          orderBy: { dayOfWeek: 'asc' }
        },
        routineMeals: {
          include: { food: true }
        }
      }
    });

    if (!routine) {
      return res.status(404).json({ status: 'error', message: 'Rutina no encontrada.' });
    }

    // Authorization: client can only access their own routine
    if (req.user.role === 'CLIENT' && routine.assignedUserId !== req.user.id) {
      return res.status(403).json({ status: 'error', message: 'No tiene permiso para acceder a esta rutina.' });
    }

    return res.status(200).json({ status: 'success', data: routine });
  } catch (error) {
    console.error('Error fetching routine by id:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al obtener la rutina.' });
  }
};

export const updateRoutine = async (req, res) => {
  const { id } = req.params;
  const { name, description, isTemplate, clientId } = req.body;
  try {
    const existing = await prisma.routine.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Rutina no encontrada.' });
    }

    const updated = await prisma.routine.update({
      where: { id },
      data: {
        name,
        description,
        isTemplate,
        assignedUserId: clientId || null
      }
    });

    return res.status(200).json({ status: 'success', data: updated });
  } catch (error) {
    console.error('Error updating routine:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al actualizar la rutina.' });
  }
};

export const deleteRoutine = async (req, res) => {
  const { id } = req.params;
  try {
    const existing = await prisma.routine.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ status: 'error', message: 'Rutina no encontrada.' });
    }

    await prisma.routine.delete({ where: { id } });
    return res.status(200).json({ status: 'success', message: 'Rutina eliminada correctamente.' });
  } catch (error) {
    console.error('Error deleting routine:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al eliminar la rutina.' });
  }
};

export const assignTemplateToClient = async (req, res) => {
  const { templateRoutineId, clientId } = req.body;
  try {
    // 1. Fetch template routine with its workouts
    const template = await prisma.routine.findUnique({
      where: { id: templateRoutineId },
      include: { routineWorkouts: true, routineMeals: true }
    });

    if (!template) {
      return res.status(404).json({ status: 'error', message: 'Plantilla de rutina no encontrada.' });
    }

    // 2. Fetch the target client user
    const clientUser = await prisma.user.findUnique({
      where: { id: clientId }
    });

    if (!clientUser || clientUser.role !== 'CLIENT') {
      return res.status(400).json({ status: 'error', message: 'El ID proporcionado no pertenece a un cliente válido.' });
    }

    // 3. Create a cloned routine in a transaction
    const newRoutine = await prisma.$transaction(async (tx) => {
      // Create cloned routine
      const cloned = await tx.routine.create({
        data: {
          name: `${template.name} (Asignada)`,
          description: template.description,
          isTemplate: false,
          assignedUserId: clientId,
          creatorId: req.user.id
        }
      });

      // Clone workouts
      if (template.routineWorkouts.length > 0) {
        const clonedWorkouts = template.routineWorkouts.map(w => ({
          routineId: cloned.id,
          workoutId: w.workoutId,
          dayOfWeek: w.dayOfWeek,
          sets: w.sets,
          reps: w.reps
        }));

        await tx.routineWorkout.createMany({
          data: clonedWorkouts
        });
      }

      // Clone meals
      if (template.routineMeals && template.routineMeals.length > 0) {
        const clonedMeals = template.routineMeals.map(m => ({
          routineId: cloned.id,
          foodId: m.foodId,
          mealTime: m.mealTime,
          dayOfWeek: m.dayOfWeek
        }));

        await tx.routineMeal.createMany({
          data: clonedMeals
        });
      }

      return cloned;
    });

    return res.status(201).json({
      status: 'success',
      message: 'Rutina asignada y clonada correctamente para el cliente.',
      data: newRoutine
    });
  } catch (error) {
    console.error('Error assigning routine:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al asignar la rutina.' });
  }
};

export const addWorkoutToRoutine = async (req, res) => {
  const { id } = req.params; // Routine ID
  const { workoutId, dayOfWeek, sets, reps } = req.body;

  try {
    const routine = await prisma.routine.findUnique({ where: { id } });
    if (!routine) {
      return res.status(404).json({ status: 'error', message: 'Rutina no encontrada.' });
    }

    if (req.user.role === 'CLIENT' && routine.assignedUserId !== req.user.id) {
      return res.status(403).json({ status: 'error', message: 'No autorizado a modificar esta rutina.' });
    }

    const workout = await prisma.workout.findUnique({ where: { id: workoutId } });
    if (!workout) {
      return res.status(404).json({ status: 'error', message: 'Ejercicio no encontrado.' });
    }

    const routineWorkout = await prisma.routineWorkout.create({
      data: {
        routineId: id,
        workoutId,
        dayOfWeek,
        sets,
        reps
      },
      include: { workout: true }
    });

    return res.status(201).json({ status: 'success', data: routineWorkout });
  } catch (error) {
    console.error('Error adding workout to routine:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al agregar el ejercicio a la rutina.' });
  }
};

export const updateWorkoutInRoutine = async (req, res) => {
  const { id, routineWorkoutId } = req.params; // Routine ID and RoutineWorkout ID
  const { dayOfWeek, sets, reps } = req.body;

  try {
    const routineWorkout = await prisma.routineWorkout.findFirst({
      where: { id: routineWorkoutId, routineId: id },
      include: { routine: true }
    });

    if (!routineWorkout) {
      return res.status(404).json({ status: 'error', message: 'Ejercicio de rutina no encontrado.' });
    }

    if (req.user.role === 'CLIENT' && routineWorkout.routine.assignedUserId !== req.user.id) {
      return res.status(403).json({ status: 'error', message: 'No autorizado a modificar esta rutina.' });
    }

    const updated = await prisma.routineWorkout.update({
      where: { id: routineWorkoutId },
      data: {
        dayOfWeek: dayOfWeek !== undefined ? dayOfWeek : routineWorkout.dayOfWeek,
        sets: sets !== undefined ? sets : routineWorkout.sets,
        reps: reps !== undefined ? reps : routineWorkout.reps
      },
      include: { workout: true }
    });

    return res.status(200).json({ status: 'success', data: updated });
  } catch (error) {
    console.error('Error updating workout in routine:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al actualizar el ejercicio de la rutina.' });
  }
};

export const removeWorkoutFromRoutine = async (req, res) => {
  const { id, routineWorkoutId } = req.params;

  try {
    const routineWorkout = await prisma.routineWorkout.findFirst({
      where: { id: routineWorkoutId, routineId: id },
      include: { routine: true }
    });

    if (!routineWorkout) {
      return res.status(404).json({ status: 'error', message: 'Ejercicio de rutina no encontrado.' });
    }

    if (req.user.role === 'CLIENT' && routineWorkout.routine.assignedUserId !== req.user.id) {
      return res.status(403).json({ status: 'error', message: 'No autorizado a modificar esta rutina.' });
    }

    await prisma.routineWorkout.delete({
      where: { id: routineWorkoutId }
    });

    return res.status(200).json({ status: 'success', message: 'Ejercicio removido de la rutina correctamente.' });
  } catch (error) {
    console.error('Error removing workout from routine:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al remover el ejercicio de la rutina.' });
  }
};

export const logWorkoutCompletion = async (req, res) => {
  const { workoutId, sets, reps, weight } = req.body;
  const userId = req.user.id;

  try {
    const workout = await prisma.workout.findUnique({ where: { id: workoutId } });
    if (!workout) {
      return res.status(404).json({ status: 'error', message: 'Ejercicio no encontrado.' });
    }

    const log = await prisma.workoutLog.create({
      data: {
        userId,
        workoutId,
        sets,
        reps,
        weight
      },
      include: { workout: true }
    });

    return res.status(201).json({ status: 'success', data: log });
  } catch (error) {
    console.error('Error logging workout completion:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al registrar el avance.' });
  }
};

export const getProgressStats = async (req, res) => {
  const { userId } = req.params;
  const requesterId = req.user.id;

  // Authorization check: Client can only see their own progress, admin can see anyone's
  if (req.user.role === 'CLIENT' && userId !== requesterId) {
    return res.status(403).json({ status: 'error', message: 'No autorizado para ver estadísticas de otro usuario.' });
  }

  try {
    // 1. Calculate the start of the current week (Monday at 00:00:00)
    const now = new Date();
    const currentDay = now.getDay(); // 0 is Sunday, 1 is Monday, etc.
    const distanceToMonday = currentDay === 0 ? 6 : currentDay - 1; // distance to last Monday
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - distanceToMonday);
    startOfWeek.setHours(0, 0, 0, 0);

    // 2. Fetch logs from start of week
    const logs = await prisma.workoutLog.findMany({
      where: {
        userId,
        completedAt: {
          gte: startOfWeek
        }
      },
      include: { workout: true },
      orderBy: { completedAt: 'asc' }
    });

    // 3. Process metrics
    const attendanceDays = new Set();
    let totalVolume = 0;
    
    // Group volume by day of week (Monday to Sunday)
    // We represent days of week as index: 0=Lunes, 1=Martes, ..., 6=Domingo
    const volumeByDay = [0, 0, 0, 0, 0, 0, 0];
    const completedCountByDay = [0, 0, 0, 0, 0, 0, 0];

    logs.forEach(log => {
      const date = new Date(log.completedAt);
      const dayIndex = date.getDay() === 0 ? 6 : date.getDay() - 1; // Convert 0(Sun)-6(Sat) to 0(Mon)-6(Sun)
      
      attendanceDays.add(date.toDateString());
      
      // Volume = sets * reps * weight
      const itemVolume = log.sets * log.reps * log.weight;
      totalVolume += itemVolume;
      volumeByDay[dayIndex] += itemVolume;
      completedCountByDay[dayIndex] += 1;
    });

    return res.status(200).json({
      status: 'success',
      data: {
        summary: {
          completedWorkoutsCount: logs.length,
          totalVolumeLifted: totalVolume,
          activeDaysCount: attendanceDays.size
        },
        chartData: {
          days: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
          volume: volumeByDay,
          completions: completedCountByDay
        }
      }
    });
  } catch (error) {
    console.error('Error fetching progress statistics:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al obtener las estadísticas.' });
  }
};

export const addMealToRoutine = async (req, res) => {
  const { id } = req.params;
  const { foodId, mealTime, dayOfWeek } = req.body;

  try {
    const routine = await prisma.routine.findUnique({ where: { id } });
    if (!routine) {
      return res.status(404).json({ status: 'error', message: 'Rutina no encontrada.' });
    }

    const food = await prisma.food.findUnique({ where: { id: foodId } });
    if (!food) {
      return res.status(404).json({ status: 'error', message: 'Comida no encontrada.' });
    }

    const routineMeal = await prisma.routineMeal.create({
      data: {
        routineId: id,
        foodId,
        mealTime,
        dayOfWeek: dayOfWeek ? parseInt(dayOfWeek) : 1
      },
      include: { food: true }
    });

    return res.status(201).json({ status: 'success', data: routineMeal });
  } catch (error) {
    console.error('Error adding meal to routine:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al agregar la comida a la rutina.' });
  }
};

export const removeMealFromRoutine = async (req, res) => {
  const { id, routineMealId } = req.params;

  try {
    const routineMeal = await prisma.routineMeal.findFirst({
      where: { id: routineMealId, routineId: id }
    });

    if (!routineMeal) {
      return res.status(404).json({ status: 'error', message: 'Comida de rutina no encontrada.' });
    }

    await prisma.routineMeal.delete({
      where: { id: routineMealId }
    });

    return res.status(200).json({ status: 'success', message: 'Comida removida de la rutina correctamente.' });
  } catch (error) {
    console.error('Error removing meal from routine:', error);
    return res.status(500).json({ status: 'error', message: 'Error interno al remover la comida de la rutina.' });
  }
};
