import React from "react";
import styles from "../../styles/styles";

const brandLogos = [
  {
    name: "Sony",
    src: "https://logos-world.net/wp-content/uploads/2020/04/Sony-Logo.png",
  },
  {
    name: "Dell",
    src: "https://logos-world.net/wp-content/uploads/2020/08/Dell-Logo-1989-2016.png",
  },
  {
    name: "LG",
    src: "https://logos-world.net/wp-content/uploads/2020/05/LG-Logo.png",
  },
  {
    name: "Apple",
    src: "https://logos-world.net/wp-content/uploads/2020/04/Apple-Logo.png",
  },
  {
    name: "Microsoft",
    src: "https://logos-world.net/wp-content/uploads/2020/09/Microsoft-Logo.png",
  },
];

const Sponsored = () => {
  return (
    <div
      className={`${styles.section} hidden sm:block bg-white py-10 px-5 mb-12 cursor-pointer rounded-xl`}
    >
      <div className="flex justify-between items-center w-full gap-4 flex-wrap">
        {brandLogos.map((brand) => (
          <div className="flex items-center justify-center flex-1 min-w-[120px]" key={brand.name}>
            <img
              src={brand.src}
              alt={brand.name}
              className="h-[60px] w-[150px] object-contain"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

export default Sponsored;
