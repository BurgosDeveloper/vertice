-- AlterTable
ALTER TABLE "Food" ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'Otros',
ADD COLUMN     "imageUrl" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "profilePictureUrl" TEXT;

-- AlterTable
ALTER TABLE "RoutineMeal" ADD COLUMN     "dayOfWeek" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "Workout" ADD COLUMN     "imageUrl" TEXT NOT NULL DEFAULT '';
