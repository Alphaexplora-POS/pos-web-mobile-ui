import { useHomeViewModel } from '../viewModels/usePageContentViewModels';
import HeroSection from './home/HeroSection';
import CounterSection from './home/CounterSection';
import RoomsSection from './home/RoomsSection';
import IslandsSection from './home/IslandsSection';
import OfflineSection from './home/OfflineSection';
import DoorSection from './home/DoorSection';

const HomePage: React.FC = () => {
  const { data } = useHomeViewModel();
  return (
    <>
      <HeroSection hero={data.hero} sale={data.sale} />
      <CounterSection title={data.counter.title} steps={data.counter.steps} />
      <RoomsSection title={data.rooms.title} body={data.rooms.body} rooms={data.rooms.items} />
      <IslandsSection islands={data.islands} />
      <OfflineSection offline={data.offline} />
      <DoorSection door={data.door} />
    </>
  );
};

export default HomePage;
